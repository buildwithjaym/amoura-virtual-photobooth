"use client"

import { useEffect, useRef, useState } from "react"
import { Clapperboard, Check, Download } from "lucide-react"
import {
  downloadBlob,
  loadSingleMotionClip,
  motionClipFilename,
  type LoadedMotionClip,
} from "@/lib/booth/motion-storage"

export function MotionClipCard({ className = "" }: { className?: string }) {
  const [clip, setClip] = useState<LoadedMotionClip | null>(null)
  const [isSaved, setIsSaved] = useState(false)
  const clipUrlRef = useRef<string | null>(null)

  useEffect(() => {
    let cancelled = false

    loadSingleMotionClip()
      .then((loaded) => {
        if (cancelled) {
          if (loaded) URL.revokeObjectURL(loaded.url)
          return
        }

        clipUrlRef.current = loaded?.url ?? null
        setClip(loaded)
      })
      .catch((error) => {
        console.error("Could not load boomerang clip:", error)
      })

    return () => {
      cancelled = true
      if (clipUrlRef.current) {
        URL.revokeObjectURL(clipUrlRef.current)
        clipUrlRef.current = null
      }
    }
  }, [])

  if (!clip) return null

  function handleDownload() {
    if (!clip) return

    downloadBlob(clip.blob, motionClipFilename(clip.extension))
    setIsSaved(true)
    window.setTimeout(() => setIsSaved(false), 2500)
  }

  return (
    <section
      aria-label="Boomerang clip"
      className={`rounded-[1.4rem] border border-amoura-red-soft/25 bg-black/50 p-4 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amoura-pink">
          <Clapperboard className="h-3.5 w-3.5 text-amoura-red-soft" />
          Boomerang clip
        </span>
        <span className="rounded-full border border-amoura-red-soft/30 bg-amoura-red/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-amoura-pink">
          Video
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <a
          href={clip.url}
          target="_blank"
          rel="noreferrer"
          aria-label="Open boomerang clip in a new tab"
          className="shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black transition hover:border-amoura-red-soft/45"
        >
          <video
            src={clip.url}
            poster={clip.poster}
            autoPlay
            loop
            muted
            playsInline
            className="h-28 w-[63px] object-cover"
          />
        </a>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-amoura-cream">
            Seamless loop
          </p>
          <p className="mt-0.5 text-[11px] text-amoura-muted">
            {clip.extension.toUpperCase()} ·{" "}
            {(clip.durationMs / 1000).toFixed(1)}s · {clip.width}×{clip.height}
          </p>

          <button
            type="button"
            onClick={handleDownload}
            className="mt-2.5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-amoura-red-soft/35 bg-amoura-red/20 px-4 text-xs font-semibold text-amoura-cream transition hover:border-amoura-red-soft/60 active:scale-[0.98] sm:w-auto"
          >
            {isSaved ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {isSaved ? "Downloaded" : "Download clip"}
          </button>
        </div>
      </div>
    </section>
  )
}
