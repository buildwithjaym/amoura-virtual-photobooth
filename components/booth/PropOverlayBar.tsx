"use client"

import { Sparkles } from "lucide-react"
import { BOOTH_PROPS, type PropOption } from "@/lib/booth/filters"

export function PropOverlayBar({
  propsList = BOOTH_PROPS,
  selectedPropId,
  onSelectProp,
  disabled = false,
  compact = false,
}: {
  propsList?: PropOption[]
  selectedPropId: string
  onSelectProp: (propId: string) => void
  disabled?: boolean
  compact?: boolean
}) {
  return (
    <div className="w-full">
      {!compact && (
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amoura-cream">
            <Sparkles className="h-3.5 w-3.5 text-amoura-red-soft" />
            Live Prop Overlay
          </span>
          <span className="text-[11px] text-amoura-muted">
            {propsList.find((p) => p.id === selectedPropId)?.name ?? "No Prop"}
          </span>
        </div>
      )}

      <div
        role="radiogroup"
        aria-label="Live camera props"
        className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {propsList.map((prop) => {
          const isSelected = prop.id === selectedPropId

          return (
            <button
              key={prop.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelectProp(prop.id)}
              className={`flex min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full border px-3 py-1.5 text-left transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                isSelected
                  ? "border-amoura-red-soft bg-amoura-red/20 text-amoura-cream shadow-[0_0_20px_rgba(194,31,58,0.3)]"
                  : "border-white/10 bg-black/45 text-amoura-muted hover:border-amoura-red-soft/40 hover:text-amoura-cream"
              }`}
            >
              <span className="text-base leading-none">{prop.emoji}</span>
              <span className="whitespace-nowrap text-xs font-semibold">
                {prop.name}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
