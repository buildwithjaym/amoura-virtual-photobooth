"use client"

import { Check } from "lucide-react"
import { motion } from "framer-motion"

export type BoothStep = {
  id: string
  label: string
}

export const SINGLE_BOOTH_STEPS: BoothStep[] = [
  { id: "shots", label: "Shots" },
  { id: "capture", label: "Filter & Shoot" },
  { id: "studio", label: "Strip Studio" },
]

export function BoothStepper({
  steps = SINGLE_BOOTH_STEPS,
  currentStepIndex,
  onStepClick,
}: {
  steps?: BoothStep[]
  currentStepIndex: number
  onStepClick?: (index: number) => void
}) {
  return (
    <nav aria-label="Booth progress" className="w-full">
      <ol className="flex items-center justify-between gap-2 rounded-2xl border border-amoura-red-soft/20 bg-black/45 px-3 py-2.5 backdrop-blur-xl sm:px-5">
        {steps.map((step, index) => {
          const isCompleted = index < currentStepIndex
          const isActive = index === currentStepIndex
          const isClickable = Boolean(onStepClick && index < currentStepIndex)

          return (
            <li key={step.id} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => isClickable && onStepClick?.(index)}
                className={`group flex min-h-[36px] items-center gap-2 rounded-xl px-1.5 py-1 text-left transition ${
                  isClickable ? "cursor-pointer hover:bg-white/[0.04]" : "cursor-default"
                }`}
              >
                <span
                  className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                    isCompleted
                      ? "bg-amoura-red text-white shadow-[0_0_16px_rgba(194,31,58,0.45)]"
                      : isActive
                        ? "border border-amoura-red-soft bg-amoura-red/20 text-amoura-cream"
                        : "border border-white/15 bg-white/[0.04] text-amoura-muted"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="booth-stepper-ring"
                      className="absolute inset-0 rounded-full border border-amoura-red-soft/70"
                      transition={{ type: "spring", stiffness: 320, damping: 28 }}
                    />
                  )}
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>

                <span
                  className={`truncate text-xs font-semibold sm:text-sm ${
                    isActive
                      ? "text-amoura-cream"
                      : isCompleted
                        ? "text-amoura-pink"
                        : "text-amoura-muted"
                  }`}
                >
                  {step.label}
                </span>
              </button>

              {index < steps.length - 1 && (
                <div className="hidden h-px flex-1 bg-white/10 sm:block">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isCompleted ? "w-full bg-amoura-red-soft/70" : "w-0 bg-transparent"
                    }`}
                  />
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
