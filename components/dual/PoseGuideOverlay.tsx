"use client"

import { ChevronLeft, ChevronRight, Sparkles, X } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

export type DualPose = {
  id: string
  name: string
  hint: string
}

export const DUAL_POSES: DualPose[] = [
  {
    id: "half-heart",
    name: "Half-Heart Together",
    hint: "Raise your inner hand toward the center to complete one big heart!",
  },
  {
    id: "lean-in",
    name: "Lean In & Smile",
    hint: "Lean both heads gently toward the middle like you're side by side.",
  },
  {
    id: "peace-cute",
    name: "Cute Peace Signs",
    hint: "Tilt slightly inward and flash a peace sign near your cheek.",
  },
  {
    id: "shoulder-lean",
    name: "Shoulder-to-Shoulder",
    hint: "Stand tall, lean your inner shoulders together, and smile!",
  },
]

export function PoseGuidePromptModal({
  open,
  onAccept,
  onDecline,
}: {
  open: boolean
  onAccept: () => void
  onDecline: () => void
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.22 }}
            className="w-full max-w-sm rounded-[1.75rem] border border-amoura-red-soft/25 bg-[#120609] p-6 text-center shadow-[0_0_60px_rgba(194,31,58,0.28)]"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-amoura-red-soft/30 bg-amoura-red/15">
              <Sparkles className="h-6 w-6 text-amoura-red-soft" />
            </div>

            <h2 className="amoura-serif text-3xl leading-tight text-amoura-cream">
              Would you like a Pose Guide?
            </h2>

            <p className="mt-2.5 text-sm leading-6 text-amoura-muted">
              We&apos;ll show a subtle white silhouette guide across both cameras
              so you and your partner align together in one frame. You can exit
              it anytime.
            </p>

            <div className="mt-6 grid gap-2.5">
              <button
                type="button"
                onClick={onAccept}
                className="amoura-btn-primary inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
              >
                <Sparkles className="h-4 w-4" />
                Yes, show Pose Guide
              </button>

              <button
                type="button"
                onClick={onDecline}
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full border border-amoura-red-soft/20 bg-black/35 px-5 py-2.5 text-sm font-semibold text-amoura-muted transition hover:border-amoura-red-soft/45 hover:text-amoura-cream"
              >
                No thanks, freestyle
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function PoseGuideOverlay({
  active,
  poseIndex,
  onPrev,
  onNext,
  onExit,
}: {
  active: boolean
  poseIndex: number
  onPrev: () => void
  onNext: () => void
  onExit: () => void
}) {
  if (!active) return null

  const pose = DUAL_POSES[poseIndex] ?? DUAL_POSES[0]

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Crisp white translucent silhouette guide spanning seamlessly across both halves */}
      <svg
        viewBox="0 0 800 500"
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full opacity-75 drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]"
        fill="none"
      >
        {pose.id === "half-heart" && (
          <>
            {/* Left partner silhouette */}
            <circle cx="235" cy="175" r="52" stroke="white" strokeWidth="3.5" strokeDasharray="8 6" />
            <path
              d="M120 490 C125 340, 165 275, 235 275 C285 275, 320 305, 355 340"
              stroke="white"
              strokeWidth="3.5"
              strokeDasharray="8 6"
              strokeLinecap="round"
            />
            {/* Right partner silhouette */}
            <circle cx="565" cy="175" r="52" stroke="white" strokeWidth="3.5" strokeDasharray="8 6" />
            <path
              d="M680 490 C675 340, 635 275, 565 275 C515 275, 480 305, 445 340"
              stroke="white"
              strokeWidth="3.5"
              strokeDasharray="8 6"
              strokeLinecap="round"
            />
            {/* Shared center heart guide */}
            <path
              d="M400 265 C375 220, 315 225, 325 275 C335 315, 375 345, 400 365 C425 345, 465 315, 475 275 C485 225, 425 220, 400 265 Z"
              stroke="white"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {pose.id === "lean-in" && (
          <>
            {/* Left head tilted slightly right toward center */}
            <ellipse
              cx="305"
              cy="185"
              rx="52"
              ry="62"
              transform="rotate(14 305 185)"
              stroke="white"
              strokeWidth="3.5"
              strokeDasharray="8 6"
            />
            <path
              d="M150 490 C165 345, 225 280, 300 285 C345 288, 375 320, 392 380"
              stroke="white"
              strokeWidth="3.5"
              strokeDasharray="8 6"
              strokeLinecap="round"
            />
            {/* Right head tilted slightly left toward center */}
            <ellipse
              cx="495"
              cy="185"
              rx="52"
              ry="62"
              transform="rotate(-14 495 185)"
              stroke="white"
              strokeWidth="3.5"
              strokeDasharray="8 6"
            />
            <path
              d="M650 490 C635 345, 575 280, 500 285 C455 288, 425 320, 408 380"
              stroke="white"
              strokeWidth="3.5"
              strokeDasharray="8 6"
              strokeLinecap="round"
            />
          </>
        )}

        {pose.id === "peace-cute" && (
          <>
            <circle cx="255" cy="180" r="54" stroke="white" strokeWidth="3.5" strokeDasharray="8 6" />
            <path
              d="M135 490 C145 345, 190 275, 255 275 C320 275, 360 345, 370 490"
              stroke="white"
              strokeWidth="3.5"
              strokeDasharray="8 6"
              strokeLinecap="round"
            />
            {/* Left peace fingers */}
            <path d="M195 235 L182 185 M195 235 L208 188" stroke="white" strokeWidth="4" strokeLinecap="round" />

            <circle cx="545" cy="180" r="54" stroke="white" strokeWidth="3.5" strokeDasharray="8 6" />
            <path
              d="M430 490 C440 345, 480 275, 545 275 C610 275, 655 345, 665 490"
              stroke="white"
              strokeWidth="3.5"
              strokeDasharray="8 6"
              strokeLinecap="round"
            />
            {/* Right peace fingers */}
            <path d="M605 235 L592 188 M605 235 L618 185" stroke="white" strokeWidth="4" strokeLinecap="round" />
          </>
        )}

        {pose.id === "shoulder-lean" && (
          <>
            <circle cx="285" cy="175" r="52" stroke="white" strokeWidth="3.5" strokeDasharray="8 6" />
            <path
              d="M140 490 C150 335, 200 275, 285 275 C355 275, 388 320, 398 490"
              stroke="white"
              strokeWidth="3.5"
              strokeDasharray="8 6"
              strokeLinecap="round"
            />
            <circle cx="515" cy="175" r="52" stroke="white" strokeWidth="3.5" strokeDasharray="8 6" />
            <path
              d="M402 490 C412 320, 445 275, 515 275 C600 275, 650 335, 660 490"
              stroke="white"
              strokeWidth="3.5"
              strokeDasharray="8 6"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>

      {/* Interactive Pose Switcher & Exit Pill */}
      <div className="pointer-events-auto absolute bottom-14 left-1/2 flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center justify-between gap-2 rounded-full border border-white/25 bg-black/70 px-3 py-1.5 backdrop-blur-xl sm:bottom-16">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous pose"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-xs font-semibold text-white">
            Pose {poseIndex + 1}/{DUAL_POSES.length}: {pose.name}
          </p>
          <p className="hidden truncate text-[10px] text-white/75 sm:block">
            {pose.hint}
          </p>
        </div>

        <button
          type="button"
          onClick={onNext}
          aria-label="Next pose"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onExit}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 text-[11px] font-semibold text-white transition hover:bg-amoura-red"
        >
          <X className="h-3.5 w-3.5" />
          Exit
        </button>
      </div>
    </div>
  )
}
