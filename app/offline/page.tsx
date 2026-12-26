"use client"

import Link from "next/link"
import { Camera, RefreshCw, WifiOff } from "lucide-react"

export default function OfflinePage() {
  return (
    <main className="amoura-page flex min-h-[100dvh] items-center justify-center px-5 py-10">
      <section className="w-full max-w-md rounded-[2rem] border border-amoura-red-soft/25 bg-black/55 p-7 text-center shadow-[0_0_50px_rgba(194,31,58,0.22)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-amoura-red-soft/35 bg-amoura-red/15 text-amoura-red-soft">
          <WifiOff className="h-8 w-8" />
        </div>

        <h1 className="amoura-serif mt-5 text-3xl text-amoura-cream">
          You&apos;re offline
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-amoura-muted">
          No connection right now. Cached Single Mode photostrips still work on
          your device, or reconnect to sync Dual Mode rooms.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="amoura-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>

          <Link
            href="/booth/single"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-amoura-red-soft/25 bg-white/[0.04] px-6 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/50"
          >
            <Camera className="h-4 w-4" />
            Open Single Booth
          </Link>
        </div>
      </section>
    </main>
  )
}
