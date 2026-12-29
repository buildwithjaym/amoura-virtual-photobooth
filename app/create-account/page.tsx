"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useState } from "react"
import { Check, Loader2 } from "lucide-react"
import { AuthShell, GoogleMark } from "@/components/auth/AuthShell"
import { createClient } from "@/utils/supabase/client"
import {
  readPendingAuthNext,
  sanitizeNextPath,
  savePendingAuthNext,
} from "@/lib/auth/redirect"

export default function CreateAccountPage() {
  return (
    <Suspense fallback={<CreateAccountLoading />}>
      <CreateAccountContent />
    </Suspense>
  )
}

function CreateAccountContent() {
  const [isLoading, setIsLoading] = useState(false)
  const [actionToast, setActionToast] = useState<{
    type: "success" | "error"
    title: string
    message: string
  } | null>(null)
  const [dismissedQueryToast, setDismissedQueryToast] = useState(false)

  const searchParams = useSearchParams()
  const supabase = useMemo(() => createClient(), [])

  const error = searchParams.get("error")
  const rawNext = searchParams.get("next")
  const nextPath = sanitizeNextPath(rawNext ?? readPendingAuthNext())
  const isDualInvite = nextPath.startsWith("/booth/dual")

  const queryToast = useMemo(() => {
    if (dismissedQueryToast || !error) return null
    return {
      type: "error" as const,
      title: "Account creation failed",
      message: "Something went wrong. Please try again.",
    }
  }, [error, dismissedQueryToast])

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
          redirectTo: `${siteUrl}/auth/callback?intent=signup&next=${encodeURIComponent(nextPath)}`,
          queryParams: {
            prompt: "select_account",
          },
        },
      })

      if (authError) {
        setActionToast({
          type: "error",
          title: "Google sign-up failed",
          message: "We could not connect your Google account. Please try again.",
        })
        setIsLoading(false)
      }
    } catch {
      setActionToast({
        type: "error",
        title: "Something went wrong",
        message: "Please try creating your account again.",
      })
      setIsLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Create Account"
      title="Join AmoreFrame."
      subtitle="Start free with Google to snap solo strips, invite your partner, and download in HD."
      inviteBanner={
        isDualInvite
          ? "Dual Mode invite saved. Enter the room right after"
          : undefined
      }
      toast={activeToast}
      onCloseToast={() => {
        setActionToast(null)
        setDismissedQueryToast(true)
      }}
      footer={
        <p className="text-amoura-muted">
          Already have an account?{" "}
          <Link
            href={
              nextPath !== "/dashboard"
                ? `/login?next=${encodeURIComponent(nextPath)}`
                : "/login"
            }
            className="font-semibold text-amoura-red-soft transition hover:text-amoura-pink"
          >
            Sign in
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
            Creating account...
          </>
        ) : (
          <>
            <GoogleMark />
            Create account with Google
          </>
        )}
      </button>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-amoura-muted lg:justify-start">
        <span className="inline-flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-amoura-red-soft" />
          1 to 4 shots
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-amoura-red-soft" />
          12 live filters
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-amoura-red-soft" />
          Dual Mode ready
        </span>
      </div>
    </AuthShell>
  )
}

function CreateAccountLoading() {
  return (
    <main className="amoura-page flex h-[100dvh] items-center justify-center bg-[#030303] px-4">
      <Loader2 className="h-7 w-7 animate-spin text-amoura-red-soft" />
    </main>
  )
}
