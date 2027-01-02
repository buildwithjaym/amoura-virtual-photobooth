"use client"

import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowLeft, CheckCircle2, Heart, X } from "lucide-react"

type AuthShellProps = {
  eyebrow: string
  title: string
  subtitle: string
  inviteBanner?: string
  children: React.ReactNode
  footer: React.ReactNode
  toast?: {
    type: "success" | "error"
    title: string
    message: string
  } | null
  onCloseToast?: () => void
}

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  inviteBanner,
  children,
  footer,
  toast,
  onCloseToast,
}: AuthShellProps) {
  return (
    <main className="amoura-page relative flex h-[100dvh] w-full overflow-hidden bg-[#030303]">
      {/* Toast Notification (anchored cleanly at top-right on desktop, top-center on mobile) */}
      {toast && onCloseToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-4 z-[90] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 sm:left-auto sm:right-5 sm:top-5 sm:translate-x-0"
        >
          <div className="flex items-start gap-3 rounded-2xl bg-[#140609]/95 p-3.5 text-amoura-cream shadow-[0_18px_48px_rgba(0,0,0,0.65)] ring-1 ring-amoura-red-soft/25 backdrop-blur-xl">
            <div
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${toast.type === "success"
                ? "bg-amoura-red/20 text-amoura-red-soft"
                : "bg-red-500/20 text-red-300"
                }`}
            >
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold sm:text-sm">{toast.title}</p>
              <p className="mt-0.5 text-xs leading-5 text-amoura-muted">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseToast}
              aria-label="Close notification"
              className="rounded-full p-1 text-amoura-muted transition hover:bg-white/10 hover:text-amoura-cream"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Ambient crimson glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amoura-red/22 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-amoura-red-deep/25 blur-[120px]"
      />

      <div className="relative grid h-full w-full lg:grid-cols-[1.06fr_0.94fr]">
        {/* Left Cinema Visual Panel (Desktop only) */}
        <aside className="relative hidden h-full overflow-hidden bg-[#090405] lg:block">
          <div className="absolute inset-0 grid grid-cols-2">
            <div className="relative h-full w-full overflow-hidden">
              <Image
                src="/images/dual-partner-left.jpg"
                alt="Couple making half-heart gesture"
                fill
                priority
                sizes="28vw"
                className="object-cover object-[90%_50%] opacity-85"
                style={{ transform: "scale(1.12) translateX(6%)" }}
              />
            </div>
            <div className="relative h-full w-full overflow-hidden">
              <Image
                src="/images/dual-partner-right.jpg"
                alt="Partner making matching half-heart gesture"
                fill
                priority
                sizes="28vw"
                className="object-cover object-[12%_52%] opacity-85"
                style={{ transform: "scale(1.14) translate(-6%, -1.5%)" }}
              />
            </div>
          </div>

          {/* Cinematic vignette gradients */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-[#030303]" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050102] via-black/25 to-black/55" />

          {/* Top brand anchor */}
          <Link
            href="/"
            aria-label="AmoreFrame home"
            className="absolute left-9 top-8 z-10 inline-flex items-center transition hover:opacity-90"
          >
            <Image
              src="/images/amoreframe-wordmark.png"
              alt="AmoreFrame"
              width={1544}
              height={258}
              priority
              className="h-8 w-auto drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]"
            />
          </Link>

          {/* Bottom cinema caption */}
          <div className="absolute bottom-10 left-9 right-12 z-10 max-w-md">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-amoura-pink">
              <Heart className="h-3.5 w-3.5 fill-amoura-red-soft text-amoura-red-soft" />
              Single &amp; Dual Booth
            </p>
            <h2 className="amoura-serif mt-3 text-4xl leading-[1.06] text-amoura-cream xl:text-5xl">
              Two places. One countdown. Yours to keep.
            </h2>
            <p className="mt-3 text-sm leading-6 text-amoura-cream/70">
              Step into your private virtual photobooth, preview 12 live
              filters, and print your strip in seconds.
            </p>
          </div>
        </aside>

        {/* Right Auth Panel (Strictly fits inside 100dvh, zero scroll) */}
        <section className="relative flex h-full w-full flex-col items-center justify-between px-5 py-5 sm:px-8 sm:py-7 lg:px-12">
          {/* Top bar with Back link */}
          <div className="flex w-full max-w-[400px] items-center justify-between lg:max-w-[420px]">
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-xs font-semibold text-amoura-muted transition hover:text-amoura-cream sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>

            <Link href="/" aria-label="AmoreFrame home" className="lg:hidden">
              <Image
                src="/images/amoreframe-wordmark.png"
                alt="AmoreFrame"
                width={1544}
                height={258}
                priority
                className="h-6 w-auto"
              />
            </Link>
          </div>

          {/* Center Form Block */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: "easeOut" }}
            className="w-full max-w-[380px] sm:max-w-[400px]"
          >
            {/* Compact icon emblem on mobile & desktop */}
            <div className="mb-5 flex justify-center lg:mb-6 lg:justify-start">
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-[#110508] p-2.5 shadow-[0_0_32px_rgba(194,31,58,0.28)] ring-1 ring-amoura-red-soft/35">
                <Image
                  src="/images/amoreframe-icon.png"
                  alt="AmoreFrame icon"
                  width={738}
                  height={733}
                  priority
                  className="h-full w-full object-contain"
                />
              </div>
            </div>

            <div className="text-center lg:text-left">
              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-amoura-red-soft">
                {eyebrow}
              </p>

              {inviteBanner && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-amoura-red/18 px-3.5 py-1.5 text-xs font-semibold text-amoura-pink ring-1 ring-amoura-red-soft/30">
                  <Heart className="h-3.5 w-3.5 shrink-0 text-amoura-red-soft" />
                  <span>{inviteBanner}</span>
                </div>
              )}

              <h1 className="amoura-serif mt-2.5 text-4xl leading-[1.06] text-amoura-cream sm:text-[2.85rem]">
                {title}
              </h1>

              <p className="mt-3 text-sm leading-6 text-amoura-muted sm:text-[15px]">
                {subtitle}
              </p>
            </div>

            <div className="mt-6">{children}</div>

            <div className="mt-5 text-center text-sm lg:text-left">
              {footer}
            </div>
          </motion.div>

          {/* Subtle bottom note */}
          <p className="w-full max-w-[400px] text-center text-[11px] leading-5 text-amoura-muted/75 lg:max-w-[400px] lg:text-left">
            By continuing, you agree to use AmoreFrame to create and save your
            photobooth memories.
          </p>
        </section>
      </div>
    </main>
  )
}

export function GoogleMark() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38z"
      />
    </svg>
  )
}
