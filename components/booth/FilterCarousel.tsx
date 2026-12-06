"use client"

import { Sparkles } from "lucide-react"
import { BOOTH_FILTERS, type FilterOption } from "@/lib/booth/filters"

export function FilterCarousel({
  filters = BOOTH_FILTERS,
  selectedFilterId,
  onSelectFilter,
  disabled = false,
  compact = false,
}: {
  filters?: FilterOption[]
  selectedFilterId: string
  onSelectFilter: (filterId: string) => void
  disabled?: boolean
  compact?: boolean
}) {
  return (
    <div className="w-full">
      {!compact && (
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amoura-cream">
            <Sparkles className="h-3.5 w-3.5 text-amoura-red-soft" />
            Live Filter
          </span>
          <span className="text-[11px] text-amoura-muted">
            {filters.find((f) => f.id === selectedFilterId)?.name ?? "Original"}
          </span>
        </div>
      )}

      <div
        role="radiogroup"
        aria-label="Camera filters"
        className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {filters.map((filter) => {
          const isSelected = filter.id === selectedFilterId

          return (
            <button
              key={filter.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelectFilter(filter.id)}
              className={`flex min-h-[44px] shrink-0 snap-start items-center gap-2 rounded-full border px-3 py-1.5 text-left transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                isSelected
                  ? "border-amoura-red-soft bg-amoura-red/20 text-amoura-cream shadow-[0_0_20px_rgba(194,31,58,0.3)]"
                  : "border-white/10 bg-black/45 text-amoura-muted hover:border-amoura-red-soft/40 hover:text-amoura-cream"
              }`}
            >
              <span
                className="h-5 w-5 shrink-0 rounded-full border border-white/25"
                style={{ background: filter.swatch }}
              />
              <span className="whitespace-nowrap text-xs font-semibold">
                {filter.name}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
