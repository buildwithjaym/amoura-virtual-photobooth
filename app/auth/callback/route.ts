import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

function isNewOAuthUser(createdAt?: string, lastSignInAt?: string) {
  if (!createdAt) return false

  const createdTime = new Date(createdAt).getTime()
  const lastSignInTime = lastSignInAt ? new Date(lastSignInAt).getTime() : createdTime

  if (Number.isNaN(createdTime) || Number.isNaN(lastSignInTime)) {
    return false
  }

  const differenceInSeconds = Math.abs(lastSignInTime - createdTime) / 1000

  return differenceInSeconds <= 10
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
    return NextResponse.redirect(errorUrl)
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=missing_auth_code", origin)
    )
  }

  const supabase = await createClient()

  const { data, error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error("Supabase auth callback error:", error.message)
    const errorUrl = new URL("/login", origin)
    errorUrl.searchParams.set("error", "auth_callback_failed")
    errorUrl.searchParams.set("reason", error.message.slice(0, 140))
    return NextResponse.redirect(errorUrl)
  }

  const user = data.user

  if (!user) {
    return NextResponse.redirect(
      new URL("/login?error=no_user_session", origin)
    )
  }

  const isNewUser = isNewOAuthUser(user.created_at, user.last_sign_in_at)

  if (intent === "signup" && !isNewUser) {
    await supabase.auth.signOut()

    const loginUrl = new URL("/login", origin)
    loginUrl.searchParams.set("message", "existing_account")
    if (next && next !== "/dashboard") {
      loginUrl.searchParams.set("next", next)
    }

    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.redirect(new URL(next, origin))
}