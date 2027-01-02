"use client"

import { memo, useEffect, useRef, useState } from "react"
import { Check, Sparkles } from "lucide-react"
import {
  JpgStripPreview,
  preloadTemplateImage,
  type JpgStripTemplate,
  type StripMediaInput,
} from "@/components/photostrips"
import type { FilterOption } from "@/lib/booth/filters"

const INITIAL_BATCH = 18
const BATCH_STEP = 18

type StripTemplateCardProps = {
  template: JpgStripTemplate
  media: StripMediaInput
  filter: FilterOption
  active: boolean
  onSelect: (designId: string) => void
  maxThumbWidthClass: string
  checkPosition: "top-right" | "bottom-right"
}

const StripTemplateCard = memo(function StripTemplateCard({
  template,
  media,
  filter,
  active,
  onSelect,
  maxThumbWidthClass,
  checkPosition,
}: StripTemplateCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(template.designId)}
      onPointerEnter={() => preloadTemplateImage(template.imageSrc)}
      onFocus={() => preloadTemplateImage(template.imageSrc)}
      style={{
        contentVisibility: "auto",
        containIntrinsicSize: "132px 260px",
      }}
      className={`group relative flex flex-col items-center rounded-2xl border p-2.5 text-left transition active:scale-[0.98] ${
        active
          ? "border-amoura-red-soft bg-amoura-red/18 shadow-[0_0_24px_rgba(194,31,58,0.32)]"
          : "border-white/10 bg-white/[0.03] hover:border-amoura-red-soft/45"
      }`}
    >
      {template.popular && (
        <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amoura-red to-amoura-red-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-[0_0_12px_rgba(255,95,122,0.45)]">
          <Sparkles className="h-2.5 w-2.5" />
          Popular
        </span>
      )}

      <div
        className={`relative w-full overflow-hidden rounded-lg shadow-md ${maxThumbWidthClass}`}
      >
        <JpgStripPreview
          fit="thumb"
          template={template}
          media={media}
          filter={filter}
        />
        {active && (
          <span
            className={`absolute flex items-center justify-center rounded-full bg-amoura-red text-white shadow ${
              checkPosition === "bottom-right"
                ? "bottom-1.5 right-1.5 h-6 w-6 ring-2 ring-white/80"
                : "right-1.5 top-1.5 h-5 w-5"
            }`}
          >
            <Check
              className={checkPosition === "bottom-right" ? "h-3.5 w-3.5" : "h-3 w-3"}
            />
          </span>
        )}
      </div>

      <p className="mt-2.5 text-center text-xs font-semibold text-amoura-cream sm:text-sm">
        {template.name}
      </p>
      <p className="text-center text-[11px] text-amoura-muted">
        {template.subtitle}
      </p>
    </button>
  )
})

type StripTemplateGridProps = {
  templates: JpgStripTemplate[]
  selectedDesignId: string
  categoryKey: string
  media: StripMediaInput
  filter: FilterOption
  onSelect: (designId: string) => void
  maxThumbWidthClass?: string
  checkPosition?: "top-right" | "bottom-right"
}

export function StripTemplateGrid({
  templates,
  selectedDesignId,
  categoryKey,
  media,
  filter,
  onSelect,
  maxThumbWidthClass = "max-w-[112px]",
  checkPosition = "bottom-right",
}: StripTemplateGridProps) {
  const [visibleLimit, setVisibleLimit] = useState<{
    key: string
    count: number
  }>({ key: categoryKey, count: INITIAL_BATCH })
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  const currentCount =
    visibleLimit.key === categoryKey ? visibleLimit.count : INITIAL_BATCH
  const visibleTemplates = templates.slice(0, currentCount)
  const hasMore = currentCount < templates.length

  useEffect(() => {
    if (!hasMore) return
    const node = sentinelRef.current
    if (!node || typeof IntersectionObserver === "undefined") return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleLimit((prev) => ({
            key: categoryKey,
            count: Math.min(
              templates.length,
              (prev.key === categoryKey ? prev.count : INITIAL_BATCH) +
                BATCH_STEP
            ),
          }))
        }
      },
      { rootMargin: "240px" }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, categoryKey, templates.length])

  return (
    <>
      <div className="grid grid-cols-2 gap-3 pb-2 pt-1 sm:grid-cols-3">
        {visibleTemplates.map((template) => (
          <StripTemplateCard
            key={template.id}
            template={template}
            media={media}
            filter={filter}
            active={template.designId === selectedDesignId}
            onSelect={onSelect}
            maxThumbWidthClass={maxThumbWidthClass}
            checkPosition={checkPosition}
          />
        ))}
      </div>

      {hasMore && (
        <div
          ref={sentinelRef}
          className="flex justify-center pb-3 pt-1"
        >
          <button
            type="button"
            onClick={() =>
              setVisibleLimit({
                key: categoryKey,
                count: Math.min(templates.length, currentCount + BATCH_STEP),
              })
            }
            className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-amoura-red-soft/25 bg-white/[0.04] px-5 py-1.5 text-xs font-semibold text-amoura-pink transition hover:border-amoura-red-soft/50 hover:text-amoura-cream"
          >
            Load more ({templates.length - currentCount} remaining)
          </button>
        </div>
      )}
    </>
  )
}
