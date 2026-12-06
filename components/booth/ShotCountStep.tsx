"use client"

import { ArrowRight, Camera, Sparkles } from "lucide-react"
import { motion } from "framer-motion"
import { SHOT_COUNT_OPTIONS, type ShotCount } from "@/lib/booth/filters"

export function ShotCountStep({
  selectedCount,
  onSelectCount,
  onContinue,
}: {
  selectedCount: ShotCount
  onSelectCount: (count: ShotCount) => void
  onContinue: () => void
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="flex flex-1 flex-col justify-between gap-6"
    >
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amoura-red-soft/25 bg-amoura-red/10 px-3.5 py-1.5 text-xs font-semibold text-amoura-pink">
            <Sparkles className="h-3.5 w-3.5 text-amoura-red-soft" />
            Step 1 of 3 · Customize your strip
          </div>

          <h1 className="amoura-serif text-3xl text-amoura-cream sm:text-5xl">
            How many photos?
          </h1>

          <p className="mx-auto mt-2.5 max-w-md text-sm leading-6 text-amoura-muted">
            Pick your frame count before you step in front of the camera. You can
            preview real-time filters on the next step.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {SHOT_COUNT_OPTIONS.map((option) => {
            const isSelected = selectedCount === option.count

            return (
              <button
                key={option.count}
                type="button"
                onClick={() => onSelectCount(option.count)}
                aria-pressed={isSelected}
                className={`group relative flex min-h-[164px] flex-col items-center justify-between rounded-2xl border p-4 text-center transition active:scale-[0.98] sm:min-h-[192px] sm:rounded-3xl ${
                  isSelected
                    ? "border-amoura-red-soft bg-amoura-red/15 shadow-[0_0_32px_rgba(194,31,58,0.28)]"
                    : "border-amoura-red-soft/20 bg-white/[0.03] hover:border-amoura-red-soft/45 hover:bg-white/[0.05]"
                }`}
              >
                {option.badge && (
                  <span
                    className={`absolute -top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isSelected
                        ? "bg-amoura-red text-white"
                        : "border border-amoura-red-soft/30 bg-card text-amoura-pink"
                    }`}
                  >
                    {option.badge}
                  </span>
                )}

                {/* Mini photostrip visual preview */}
                <div
                  className={`mt-1 flex w-14 flex-col gap-1 rounded-lg border p-1.5 transition ${
                    isSelected
                      ? "border-amoura-red-soft/60 bg-black/60"
                      : "border-white/10 bg-black/40"
                  }`}
                >
                  {Array.from({ length: option.count }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-full rounded-[3px] transition ${
                        option.count === 1
                          ? "h-12"
                          : option.count === 2
                            ? "h-6"
                            : option.count === 3
                              ? "h-4"
                              : "h-3"
                      } ${
                        isSelected
                          ? "bg-gradient-to-br from-amoura-red-soft/75 to-amoura-red/50"
                          : "bg-white/15 group-hover:bg-white/25"
                      }`}
                    />
                  ))}
                </div>

                <div className="mt-3">
                  <p className="text-base font-bold text-amoura-cream sm:text-lg">
                    {option.title}
                  </p>
                  <p className="mt-0.5 text-xs text-amoura-muted">
                    {option.subtitle}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Desktop primary CTA */}
        <div className="hidden justify-center pt-2 lg:flex">
          <button
            type="button"
            onClick={onContinue}
            className="amoura-btn-primary inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full px-8 py-3.5 text-sm font-semibold"
          >
            <Camera className="h-4 w-4" />
            Continue with {selectedCount} {selectedCount === 1 ? "Photo" : "Photos"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile thumb-zone bottom bar */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-amoura-red-soft/20 bg-black/85 px-4 pt-3 backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
      >
        <button
          type="button"
          onClick={onContinue}
          className="amoura-btn-primary inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold"
        >
          <Camera className="h-4 w-4" />
          Continue with {selectedCount} {selectedCount === 1 ? "Photo" : "Photos"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </motion.section>
  )
}
