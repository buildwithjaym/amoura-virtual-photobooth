"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowLeft,
  Check,
  Download,
  Loader2,
  RefreshCcw,
} from "lucide-react"
import { BoothStepper } from "@/components/booth/BoothStepper"
import { PhotoProcessingOverlay } from "@/components/booth/PhotoProcessingOverlay"
import {
  getTemplatesForShotCount,
  STRIP_2X6_HEIGHT,
  STRIP_2X6_WIDTH,
  type JpgStripTemplate,
} from "@/components/photostrips"
import {
  BOOTH_FILTERS,
  SINGLE_PHOTOS_STORAGE_KEY,
  type FilterOption,
} from "@/lib/booth/filters"

type WizardStep = "design" | "save"

const STORAGE_KEY = SINGLE_PHOTOS_STORAGE_KEY
const MAX_PHOTOS = 4

const WIZARD_STEPS: { id: WizardStep; label: string }[] = [
  { id: "design", label: "Choose Strip" },
  { id: "save", label: "Filter & Save" },
]

const STEP_TITLES: Record<WizardStep, string> = {
  design: "Pick your 2×6 strip",
  save: "Filter & Download",
}

export default function ResultClient() {
  const [photos, setPhotos] = useState<string[]>([])
  const [selectedDesignId, setSelectedDesignId] = useState("theater-show")
  const [selectedFilterId, setSelectedFilterId] = useState("original")
  const [loading, setLoading] = useState(true)
  const [isDeveloping, setIsDeveloping] = useState(true)
  const [isDownloading, setIsDownloading] = useState(false)
  const [wizardStepIndex, setWizardStepIndex] = useState(0)

  const availableTemplates = useMemo(
    () => getTemplatesForShotCount(photos.length || 3),
    [photos.length]
  )

  const selectedTemplate = useMemo(
    () =>
      availableTemplates.find((t) => t.designId === selectedDesignId) ??
      availableTemplates[0],
    [availableTemplates, selectedDesignId]
  )

  const selectedFilter = useMemo(
    () => BOOTH_FILTERS.find((f) => f.id === selectedFilterId) ?? BOOTH_FILTERS[0],
    [selectedFilterId]
  )

  useEffect(() => {
    const raw = sessionStorage.getItem(STORAGE_KEY)

    if (!raw) {
      window.location.href = "/booth/single"
      return
    }

    try {
      const parsed = JSON.parse(raw)

      if (!Array.isArray(parsed) || parsed.length === 0) {
        window.location.href = "/booth/single"
        return
      }

      setPhotos(parsed.slice(0, MAX_PHOTOS))
    } catch {
      window.location.href = "/booth/single"
      return
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (loading || photos.length === 0) return
    const timer = window.setTimeout(() => {
      setIsDeveloping(false)
    }, 850)
    return () => window.clearTimeout(timer)
  }, [loading, photos.length])

  function retakePhotos() {
    sessionStorage.removeItem(STORAGE_KEY)
    window.location.href = "/booth/single"
  }

  async function handleDownload() {
    if (photos.length === 0 || isDownloading) return

    try {
      setIsDownloading(true)

      const canvas = document.createElement("canvas")
      canvas.width = STRIP_2X6_WIDTH
      canvas.height = STRIP_2X6_HEIGHT

      const ctx = canvas.getContext("2d")
      if (!ctx) return

      await drawJpgTemplateStrip({
        ctx,
        template: selectedTemplate,
        photos,
        filter: selectedFilter,
      })

      const link = document.createElement("a")
      link.href = canvas.toDataURL("image/jpeg", 0.95)
      link.download = `amoreframe-2x6-${selectedTemplate.id}-${selectedFilter.id}-${Date.now()}.jpg`
      link.click()
    } catch (error) {
      console.error("Download error:", error)
      alert("We could not download your photostrip. Please try again.")
    } finally {
      setIsDownloading(false)
    }
  }

  if (loading) {
    return (
      <main className="amoura-page flex min-h-screen items-center justify-center px-6">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-amoura-red-soft" />
          <p className="mt-4 text-amoura-muted">
            Preparing your 2×6 photostrip...
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="amoura-page min-h-[100dvh] overflow-x-hidden">
      <section className="relative px-3 py-3 sm:px-6 sm:py-4 lg:px-8">
        <div className="relative mx-auto max-w-7xl">
          <header className="rounded-[1.35rem] border border-amoura-red-soft/20 bg-black/45 px-4 py-3 backdrop-blur-xl sm:px-5">
            <div className="flex items-center justify-between gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 text-sm font-semibold text-amoura-muted transition hover:text-amoura-cream"
              >
                <ArrowLeft className="h-4 w-4" />
                Dashboard
              </Link>

              <div className="text-right">
                <p className="amoura-serif text-xl leading-none text-amoura-red-soft sm:text-2xl">
                  Memory Booth
                </p>
                <p className="text-xs text-amoura-muted">
                  2×6 Photostrip · Choose Strip → Filter &amp; Save
                </p>
              </div>
            </div>
          </header>

          <div className="mt-3">
            <BoothStepper currentStepIndex={2} />
          </div>

          <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(280px,0.72fr)_minmax(0,1fr)]">
            {/* Left: Full 2x6 Preview */}
            <section className="relative flex flex-col justify-between rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/45 p-4 backdrop-blur-xl sm:p-5">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amoura-red-soft/25 bg-amoura-red/10 px-3 py-1 font-semibold text-amoura-pink">
                  2×6 in Print · {selectedTemplate.slots.length} Frames
                </span>
                <span className="text-amoura-muted">{selectedTemplate.name}</span>
              </div>

              <div className="relative flex h-[52dvh] min-h-[360px] items-center justify-center sm:h-[58dvh] lg:h-[calc(100dvh-14.5rem)] lg:min-h-[460px] lg:max-h-[700px]">
                <AnimatePresence mode="wait">
                  {isDeveloping || isDownloading ? (
                    <PhotoProcessingOverlay
                      key="processing"
                      label={
                        isDownloading
                          ? "Exporting 2×6 print..."
                          : "Developing your 2×6 strip..."
                      }
                      sublabel={
                        isDownloading
                          ? "Rendering high-resolution 600×1800 JPG"
                          : "Placing your shots into the photostrip"
                      }
                    />
                  ) : (
                    <motion.div
                      key={`${selectedTemplate.id}-${selectedFilterId}`}
                      initial={{ opacity: 0, y: 12, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                      className="flex h-full w-full items-center justify-center"
                    >
                      <JpgStripPreview
                        template={selectedTemplate}
                        photos={photos}
                        filter={selectedFilter}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* Right: 2-Step Inline Studio */}
            <aside className="flex min-w-0 flex-col rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/50 p-4 backdrop-blur-2xl sm:p-5 lg:h-[calc(100dvh-9.5rem)] lg:min-h-[520px] lg:max-h-[760px]">
              <div className="grid grid-cols-2 gap-2 pb-2">
                {WIZARD_STEPS.map((wizardStep, index) => {
                  const active = index === wizardStepIndex
                  const done = index < wizardStepIndex
                  return (
                    <button
                      key={wizardStep.id}
                      type="button"
                      onClick={() => setWizardStepIndex(index)}
                      className={`min-h-[40px] rounded-full px-3 py-1.5 text-center text-xs font-semibold transition sm:text-sm ${
                        active
                          ? "bg-amoura-red text-white shadow-[0_0_18px_rgba(194,31,58,0.4)]"
                          : done
                            ? "border border-amoura-red-soft/35 bg-amoura-red/15 text-amoura-pink"
                            : "border border-white/10 bg-white/[0.04] text-amoura-muted hover:text-amoura-cream"
                      }`}
                    >
                      {index + 1}. {wizardStep.label}
                    </button>
                  )
                })}
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <h1 className="amoura-serif text-2xl leading-none text-amoura-cream sm:text-3xl">
                  {STEP_TITLES[WIZARD_STEPS[wizardStepIndex].id]}
                </h1>
              </div>

              <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
                {WIZARD_STEPS[wizardStepIndex].id === "design" && (
                  <div className="grid grid-cols-2 gap-3 pb-2 sm:grid-cols-3">
                    {availableTemplates.map((template) => {
                      const active = template.designId === selectedTemplate.designId
                      return (
                        <button
                          key={template.id}
                          type="button"
                          onClick={() => {
                            setSelectedDesignId(template.designId)
                            setWizardStepIndex(1)
                          }}
                          className={`group relative flex flex-col items-center rounded-2xl border p-2.5 text-left transition active:scale-[0.98] ${
                            active
                              ? "border-amoura-red-soft bg-amoura-red/15 shadow-[0_0_24px_rgba(194,31,58,0.28)]"
                              : "border-white/10 bg-white/[0.03] hover:border-amoura-red-soft/45"
                          }`}
                        >
                          {template.popular && (
                            <span className="absolute -top-2 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-amoura-red to-amoura-red-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-[0_0_12px_rgba(255,95,122,0.5)]">
                              ★ Popular
                            </span>
                          )}
                          <div className="relative mt-1 w-full max-w-[115px] overflow-hidden rounded-lg shadow-lg">
                            <JpgStripPreview
                              template={template}
                              photos={photos}
                              filter={selectedFilter}
                            />
                            {active && (
                              <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amoura-red text-white shadow">
                                <Check className="h-3 w-3" />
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
                    })}
                  </div>
                )}

                {WIZARD_STEPS[wizardStepIndex].id === "save" && (
                  <div className="space-y-5 pb-2">
                    <div>
                      <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-amoura-muted">
                        Choose Filter
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {BOOTH_FILTERS.map((filter) => {
                          const active = selectedFilterId === filter.id
                          return (
                            <button
                              key={filter.id}
                              type="button"
                              onClick={() => setSelectedFilterId(filter.id)}
                              className={`flex min-h-[52px] items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition active:scale-[0.97] ${
                                active
                                  ? "border-amoura-red-soft bg-amoura-red/15 shadow-[0_0_18px_rgba(194,31,58,0.22)]"
                                  : "border-white/10 bg-black/30 hover:border-amoura-red-soft/40"
                              }`}
                            >
                              <span
                                className="h-6 w-6 shrink-0 rounded-full border border-white/25"
                                style={{ background: filter.swatch }}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-amoura-cream">
                                  {filter.name}
                                </p>
                                <p className="truncate text-[10px] text-amoura-muted">
                                  {filter.subtitle}
                                </p>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="grid gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleDownload}
                        disabled={isDownloading}
                        className="amoura-btn-primary inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {isDownloading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        {isDownloading ? "Exporting 2×6 JPG..." : "Download 2×6 Photostrip"}
                      </button>

                      <button
                        type="button"
                        onClick={retakePhotos}
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-amoura-red-soft/25 bg-black/35 px-6 py-2.5 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/50"
                      >
                        <RefreshCcw className="h-4 w-4" />
                        Retake Photos
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Thumb-Zone Navigation */}
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => setWizardStepIndex(0)}
                  className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-amoura-red-soft/20 bg-black/35 px-5 py-2.5 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/45 ${
                    wizardStepIndex === 0 ? "invisible" : ""
                  }`}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                {wizardStepIndex === 0 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStepIndex(1)}
                    className="amoura-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
                  >
                    Next · Filter &amp; Save
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={isDownloading}
                    className="amoura-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-70"
                  >
                    <Download className="h-4 w-4" />
                    Download 2×6
                  </button>
                )}
              </div>
            </aside>
          </section>
        </div>
      </section>
    </main>
  )
}

function JpgStripPreview({
  template,
  photos,
  filter,
}: {
  template: JpgStripTemplate
  photos: string[]
  filter: FilterOption
}) {
  return (
    <div
      className="relative h-full max-h-full w-auto max-w-full overflow-hidden rounded-xl shadow-2xl"
      style={{ aspectRatio: `${template.width} / ${template.height}` }}
    >
      <img
        src={template.imageSrc}
        alt={template.name}
        className="h-full w-full object-cover"
      />

      {template.slots.map((slot, index) => {
        const photo = photos[index % photos.length]
        if (!photo) return null

        return (
          <div
            key={index}
            className="absolute overflow-hidden"
            style={{
              left: `${(slot.x / template.width) * 100}%`,
              top: `${(slot.y / template.height) * 100}%`,
              width: `${(slot.width / template.width) * 100}%`,
              height: `${(slot.height / template.height) * 100}%`,
              borderRadius: slot.radius
                ? `${(slot.radius / template.width) * 100}% / ${(slot.radius / template.height) * 100}%`
                : undefined,
            }}
          >
            <img
              src={photo}
              alt={`Shot ${index + 1}`}
              className="h-full w-full object-cover"
              style={{ filter: filter.cssFilter, transition: "filter 250ms ease" }}
            />
          </div>
        )
      })}
    </div>
  )
}

async function drawJpgTemplateStrip({
  ctx,
  template,
  photos,
  filter,
}: {
  ctx: CanvasRenderingContext2D
  template: JpgStripTemplate
  photos: string[]
  filter: FilterOption
}) {
  const bgTemplate = await loadImage(template.imageSrc)
  ctx.drawImage(bgTemplate, 0, 0, template.width, template.height)

  for (let i = 0; i < template.slots.length; i += 1) {
    const slot = template.slots[i]
    const photoSrc = photos[i % photos.length]
    if (!photoSrc) continue

    const img = await loadImage(photoSrc)

    ctx.save()
    if (slot.radius && slot.radius > 0) {
      roundedPath(ctx, slot.x, slot.y, slot.width, slot.height, slot.radius)
      ctx.clip()
    }
    drawImageCover(ctx, img, slot.x, slot.y, slot.width, slot.height, filter.canvasFilter)
    ctx.restore()
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = (err) => reject(err)
    img.src = src
  })
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  filter: string
) {
  const scale = Math.max(dw / img.width, dh / img.height)
  const sw = dw / scale
  const sh = dh / scale
  const sx = (img.width - sw) / 2
  const sy = (img.height - sh) / 2

  ctx.save()
  ctx.filter = filter === "none" ? "none" : filter
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
  ctx.restore()
}

function roundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}
