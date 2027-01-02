import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

function isNewOAuthUser(createdAt?: string, lastSignInAt?: string) {
  if (!createdAt) return false

  const createdTime = new Date(createdAt).getTime()
  const lastSignInTime = lastSignInAt
    ? new Date(lastSignInAt).getTime()
    : createdTime

  if (Number.isNaN(createdTime) || Number.isNaN(lastSignInTime)) {
    return false
  }

  return Math.abs(lastSignInTime - createdTime) / 1000 <= 10
}

function redirectNoStore(url: URL) {
  const res = NextResponse.redirect(url)
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate")
  return res
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)

  const forwardedHost = request.headers.get("x-forwarded-host")
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https"
  const isLocalEnv = process.env.NODE_ENV === "development"
  const origin =
    !isLocalEnv && forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : requestUrl.origin

  const code = requestUrl.searchParams.get("code")
  const oauthError = requestUrl.searchParams.get("error")
  const oauthErrorDesc = requestUrl.searchParams.get("error_description")
  const intent = requestUrl.searchParams.get("intent") ?? "login"

  let next = requestUrl.searchParams.get("next") ?? "/dashboard"
  if (!next.startsWith("/") || next.startsWith("//")) {
    next = "/dashboard"
  }

  if (oauthError) {
    console.error("OAuth provider callback error:", oauthError, oauthErrorDesc)
    const errorUrl = new URL("/login", origin)
    errorUrl.searchParams.set("error", oauthError)
    if (oauthErrorDesc) {
      errorUrl.searchParams.set("reason", oauthErrorDesc.slice(0, 140))
    }
    return redirectNoStore(errorUrl)
  }

  if (!code) {
    return redirectNoStore(
      new URL("/login?error=missing_auth_code", origin)
    )
  }

  const cookieStore = await cookies()
  const cookiesToApply: Array<{
    name: string
    value: string
    options?: Parameters<NextResponse["cookies"]["set"]>[2]
  }> = []

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesList) {
          cookiesList.forEach(({ name, value, options }) => {
            cookiesToApply.push({ name, value, options })
            try {
              cookieStore.set(name, value, options)
            } catch {
              // Handled via cookiesToApply onto the redirect response below
            }
          })
        },
      },
    }
  )

  const applyCookiesAndRedirect = (url: URL) => {
    const response = redirectNoStore(url)
    cookiesToApply.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options)
    })
    return response
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code)

  let user = data?.user ?? null

  if (error) {
    console.error("Supabase auth callback error:", error.message)

    // If a duplicate request already consumed the single-use code, reuse the active session
    if (/flow state|code verifier/i.test(error.message)) {
      const { data: existing } = await supabase.auth.getUser()
      if (existing?.user) {
        user = existing.user
      } else {
        const errorUrl = new URL("/login", origin)
        errorUrl.searchParams.set("error", "auth_callback_failed")
        errorUrl.searchParams.set("reason", error.message.slice(0, 140))
        return applyCookiesAndRedirect(errorUrl)
      }
    } else {
      const errorUrl = new URL("/login", origin)
      errorUrl.searchParams.set("error", "auth_callback_failed")
      errorUrl.searchParams.set("reason", error.message.slice(0, 140))
      return applyCookiesAndRedirect(errorUrl)
    }
  }

  if (!user) {
    return applyCookiesAndRedirect(
      new URL("/login?error=no_user_session", origin)
    )
  }

  const isNewUser = isNewOAuthUser(user.created_at, user.last_sign_in_at)

  // Check if this authenticated account belongs to public.admin_users
  const { data: adminRecord } = await supabase
    .from("admin_users")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle()

  const isAdmin = Boolean(adminRecord)

  // Sign-up flow is strictly for regular users — never allow admin accounts to sign up
  if (intent === "signup") {
    if (isAdmin) {
      await supabase.auth.signOut()
      return applyCookiesAndRedirect(
        new URL("/login?message=admin_use_login", origin)
      )
    }

    if (!isNewUser) {
      await supabase.auth.signOut()
      const loginUrl = new URL("/login", origin)
      loginUrl.searchParams.set("message", "existing_account")
      if (next && next !== "/dashboard") {
        loginUrl.searchParams.set("next", next)
      }
      return applyCookiesAndRedirect(loginUrl)
    }
  }

  // Login flow supports both roles:
  // - Admins land on /admin by default (or explicit booth/invite `next` path)
  // - Regular users land on /dashboard by default (never /admin)
  if (isAdmin && (next === "/dashboard" || next === "/")) {
    return applyCookiesAndRedirect(new URL("/admin", origin))
  }

  if (!isAdmin && next.startsWith("/admin")) {
    return applyCookiesAndRedirect(new URL("/dashboard", origin))
  }

  return applyCookiesAndRedirect(new URL(next, origin))
}
