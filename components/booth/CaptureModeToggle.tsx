"use client"

import { Camera, Clapperboard } from "lucide-react"

export type CaptureMode = "photo" | "motion"

export function CaptureModeToggle({
  mode,
  onChange,
  disabled = false,
  motionSupported = true,
}: {
  mode: CaptureMode
  onChange: (mode: CaptureMode) => void
  disabled?: boolean
  motionSupported?: boolean
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Capture mode"
      className="grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-black/50 p-1"
    >
      <button
        type="button"
        role="radio"
        aria-checked={mode === "photo"}
        disabled={disabled}
        onClick={() => onChange("photo")}
        className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${
          mode === "photo"
            ? "border border-amoura-red-soft/40 bg-amoura-red/25 text-amoura-cream shadow-[0_0_16px_rgba(194,31,58,0.25)]"
            : "border border-transparent text-amoura-muted hover:text-amoura-cream"
        }`}
      >
        <Camera className="h-3.5 w-3.5" />
        Photo
      </button>

      <button
        type="button"
        role="radio"
        aria-checked={mode === "motion"}
        disabled={disabled || !motionSupported}
        title={
          motionSupported
            ? undefined
            : "Boomerang clips aren't supported in this browser."
        }
        onClick={() => onChange("motion")}
        className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${
          mode === "motion"
            ? "border border-amoura-red-soft/40 bg-amoura-red/25 text-amoura-cream shadow-[0_0_16px_rgba(194,31,58,0.25)]"
            : "border border-transparent text-amoura-muted hover:text-amoura-cream"
        }`}
      >
        <Clapperboard className="h-3.5 w-3.5" />
        Boomerang
      </button>
    </div>
  )
}
