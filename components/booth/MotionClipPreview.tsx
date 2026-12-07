"use client"

import { useState } from "react"
import {
  Check,
  Download,
  Loader2,
  RefreshCcw,
  Sparkles,
  X,
} from "lucide-react"
import type { MotionClip } from "@/lib/booth/motion"

export function MotionClipPreview({
  clip,
  filterName,
  canUseFrame,
  onSave,
  onUseFrame,
  onRetake,
  onClose,
}: {
  clip: MotionClip
  filterName: string
  canUseFrame: boolean
  onSave: () => Promise<boolean>
  onUseFrame: () => void
  onRetake: () => void
  onClose: () => void
}) {
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function handleSave() {
    if (isSaving) return

    setIsSaving(true)
    try {
      const didSave = await onSave()
      if (didSave) setSaved(true)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Boomerang preview"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-[1.75rem] border border-amoura-red-soft/25 bg-card/95 shadow-[0_0_70px_rgba(194,31,58,0.3)]">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <p className="amoura-serif text-lg leading-tight text-amoura-cream">
              Boomerang ready
            </p>
            <p className="mt-0.5 truncate text-[11px] text-amoura-muted">
              {clip.width}×{clip.height} · {(clip.durationMs / 1000).toFixed(1)}s
              loop · {filterName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close boomerang preview"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-amoura-muted transition hover:text-amoura-cream"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative bg-black">
          <video
            src={clip.url}
            poster={clip.poster}
            autoPlay
            loop
            muted
            playsInline
            className="mx-auto max-h-[52dvh] w-full object-contain"
          />

          <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-amoura-cream backdrop-blur-xl">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amoura-red-soft" />
            Looping
          </span>
        </div>

        <div className="space-y-2 px-4 py-4">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="amoura-btn-primary inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : saved ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {saved ? "Saved to your device" : "Save clip"}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onUseFrame}
              disabled={!canUseFrame}
              title={
                canUseFrame
                  ? "Add a still frame from this clip to your strip"
                  : "Your strip already has all of its photos"
              }
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-amoura-red-soft/30 bg-white/[0.04] px-3 text-xs font-semibold text-amoura-pink transition hover:border-amoura-red-soft/55 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Use a frame
            </button>

            <button
              type="button"
              onClick={onRetake}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 text-xs font-semibold text-amoura-cream transition hover:border-white/30"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              Retake
            </button>
          </div>

          <p className="text-center text-[11px] leading-5 text-amoura-muted">
            {clip.extension === "mp4"
              ? "Saved as MP4 — plays in Photos, Chrome and Safari."
              : "Saved as WebM — plays in Chrome, Android and modern Safari."}
          </p>
        </div>
      </div>
    </div>
  )
}
