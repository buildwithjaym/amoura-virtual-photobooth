"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useState } from "react"
import { Loader2 } from "lucide-react"
import { AuthShell, GoogleMark } from "@/components/auth/AuthShell"
import { createClient } from "@/utils/supabase/client"
import {
  readPendingAuthNext,
  sanitizeNextPath,
  savePendingAuthNext,
} from "@/lib/auth/redirect"

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginLoading />}>
      <LoginContent />
    </Suspense>
  )
}

function LoginContent() {
  const [isLoading, setIsLoading] = useState(false)
  const [actionToast, setActionToast] = useState<{
    type: "success" | "error"
    title: string
    message: string
  } | null>(null)
  const [dismissedQueryToast, setDismissedQueryToast] = useState(false)

  const searchParams = useSearchParams()
  const supabase = useMemo(() => createClient(), [])

  const message = searchParams.get("message")
  const error = searchParams.get("error")
  const reason = searchParams.get("reason")
  const rawNext = searchParams.get("next")
  const nextPath = sanitizeNextPath(rawNext ?? readPendingAuthNext())
  const isDualInvite = nextPath.startsWith("/booth/dual")

  const queryToast = useMemo(() => {
    if (dismissedQueryToast) return null
    if (message === "admin_use_login") {
      return {
        type: "error" as const,
        title: "Admin account detected",
        message: "Sign-up is for regular users only. Please sign in here.",
      }
    }
    if (message === "existing_account") {
      return {
        type: "success" as const,
        title: "Account already exists",
        message: "Please continue by signing in with Google.",
      }
    }
    if (error) {
      const friendlyMessage =
        reason && /flow state|code verifier/i.test(reason)
          ? "Your sign-in session expired or mismatched domains. Please try signing in again."
          : reason || "Login failed. Please try again."
      return {
        type: "error" as const,
        title: "Authentication error",
        message: friendlyMessage,
      }
    }
    return null
  }, [message, error, reason, dismissedQueryToast])

  const activeToast = actionToast ?? queryToast

  useEffect(() => {
    if (rawNext) {
      savePendingAuthNext(rawNext)
    }
  }, [rawNext])

  useEffect(() => {
    if (!activeToast) return
    const timer = window.setTimeout(() => {
      setActionToast(null)
      setDismissedQueryToast(true)
    }, 4500)
    return () => window.clearTimeout(timer)
  }, [activeToast])

  async function signInWithGoogle() {
    try {
      setIsLoading(true)

      const siteUrl =
        window.location.origin || process.env.NEXT_PUBLIC_SITE_URL

      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${siteUrl}/auth/callback?intent=login&next=${encodeURIComponent(nextPath)}`,
          queryParams: {
            prompt: "select_account",
          },
        },
      })

      if (authError) {
        setActionToast({
          type: "error",
          title: "Google sign in failed",
          message: "Please try again.",
        })
        setIsLoading(false)
      }
    } catch {
      setActionToast({
        type: "error",
        title: "Something went wrong",
        message: "Please try signing in again.",
      })
      setIsLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow={isDualInvite ? "Dual Mode Invite" : "Welcome back"}
      title="Continue your memories."
      subtitle="Sign in with Google to open your booth, saved strips, and Dual Mode rooms."
      inviteBanner={
        isDualInvite ? "You will enter your partner's room next" : undefined
      }
      toast={activeToast}
      onCloseToast={() => {
        setActionToast(null)
        setDismissedQueryToast(true)
      }}
      footer={
        <p className="text-amoura-muted">
          New to AmoreFrame?{" "}
          <Link
            href={
              nextPath !== "/dashboard"
                ? `/create-account?next=${encodeURIComponent(nextPath)}`
                : "/create-account"
            }
            className="font-semibold text-amoura-red-soft transition hover:text-amoura-pink"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <button
        type="button"
        onClick={signInWithGoogle}
        disabled={isLoading}
        className="flex min-h-[54px] w-full items-center justify-center gap-3 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-black shadow-[0_14px_36px_rgba(255,255,255,0.12)] transition hover:-translate-y-0.5 hover:bg-amoura-cream active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 sm:text-base"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Signing in...
          </>
        ) : (
          <>
            <GoogleMark />
            Continue with Google
          </>
        )}
      </button>
    </AuthShell>
  )
}

function LoginLoading() {
  return (
    <main className="amoura-page flex h-[100dvh] items-center justify-center bg-[#030303] px-4">
      <Loader2 className="h-7 w-7 animate-spin text-amoura-red-soft" />
    </main>
  )
}
