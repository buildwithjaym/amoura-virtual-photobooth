"use client"

import { useRef } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { TemplateCategory } from "@/components/photostrips"

type CategoryTabsBarProps = {
  categories: { id: TemplateCategory; label: string }[]
  selectedCategory: TemplateCategory
  counts: Record<string, number>
  onSelect: (category: TemplateCategory) => void
  className?: string
}

export function CategoryTabsBar({
  categories,
  selectedCategory,
  counts,
  onSelect,
  className = "",
}: CategoryTabsBarProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)

  function scrollBy(offset: number) {
    scrollRef.current?.scrollBy({ left: offset, behavior: "smooth" })
  }

  return (
    <div className={`relative flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={() => scrollBy(-180)}
        aria-label="Scroll categories left"
        className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/50 text-amoura-muted transition hover:border-amoura-red-soft/50 hover:text-amoura-cream sm:inline-flex"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <div
        ref={scrollRef}
        className="flex min-w-0 flex-1 gap-2 overflow-x-auto scroll-smooth py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category) => {
          const active = selectedCategory === category.id
          const count = counts[category.id] ?? 0
          if (category.id !== "all" && count === 0) return null

          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelect(category.id)}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-amoura-red text-white shadow-[0_0_16px_rgba(194,31,58,0.4)]"
                  : "border border-white/10 bg-white/[0.04] text-amoura-muted hover:border-amoura-red-soft/40 hover:text-amoura-cream"
              }`}
            >
              <span>{category.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                  active
                    ? "bg-white/25 text-white"
                    : "bg-white/10 text-amoura-cream/80"
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => scrollBy(180)}
        aria-label="Scroll categories right"
        className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/50 text-amoura-muted transition hover:border-amoura-red-soft/50 hover:text-amoura-cream sm:inline-flex"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}
