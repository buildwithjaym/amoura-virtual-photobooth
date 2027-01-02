"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowLeft,
  Check,
  Download,
  Loader2,
  RefreshCcw,
} from "lucide-react"
import { CategoryTabsBar } from "@/components/booth/CategoryTabsBar"
import { PhotoProcessingOverlay } from "@/components/booth/PhotoProcessingOverlay"
import { PrintDispenseModal } from "@/components/booth/PrintDispenseModal"
import { StripTemplateGrid } from "@/components/booth/StripTemplateGrid"
import {
  drawJpgTemplateStrip,
  getTemplateCategory,
  getTemplatesForShotCount,
  JpgStripPreview,
  STRIP_2X6_HEIGHT,
  STRIP_2X6_WIDTH,
  TEMPLATE_CATEGORIES,
  type DualShotPair,
  type StripMediaInput,
  type TemplateCategory,
} from "@/components/photostrips"
import { BOOTH_FILTERS } from "@/lib/booth/filters"

type DualResultData = {
  roomCode: string
  hostName: string
  partnerName: string
  hostPhotos: string[]
  partnerPhotos: string[]
  createdAt: string
}

type WizardStep = "design" | "save"

const DUAL_RESULT_KEY = "amoreframe_dual_photos"
const subscribeStorage = () => () => {}

const WIZARD_STEPS: { id: WizardStep; label: string }[] = [
  { id: "design", label: "Choose Strip" },
  { id: "save", label: "Filter & Save" },
]

const STEP_TITLES: Record<WizardStep, string> = {
  design: "Pick your photostrip",
  save: "Filter & Download",
}

export default function DualResultClient() {
  const rawData = useSyncExternalStore(
    subscribeStorage,
    () => sessionStorage.getItem(DUAL_RESULT_KEY),
    () => undefined
  )
  const data = useMemo<DualResultData | null>(() => {
    if (!rawData) return null
    try {
      const parsed = JSON.parse(rawData) as DualResultData
      if (!parsed.hostPhotos?.length || !parsed.partnerPhotos?.length) {
        return null
      }
      return parsed
    } catch {
      return null
    }
  }, [rawData])
  const [selectedDesignId, setSelectedDesignId] = useState("ny-champagne-gold")
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory>("all")
  const [selectedFilterId, setSelectedFilterId] = useState("original")
  const [isDeveloping, setIsDeveloping] = useState(true)
  const [isDownloading, setIsDownloading] = useState(false)
  const [justDownloaded, setJustDownloaded] = useState(false)
  const [printDataUrl, setPrintDataUrl] = useState<string | null>(null)
  const [printFilename, setPrintFilename] = useState("amoreframe-dual-strip.jpg")
  const [showPrintModal, setShowPrintModal] = useState(false)
  const [wizardStepIndex, setWizardStepIndex] = useState(0)

  useEffect(() => {
    if (rawData === undefined) return
    if (!data) {
      window.location.href = "/booth/dual"
    }
  }, [rawData, data])

  const pairs = useMemo<DualShotPair[]>(() => {
    if (!data) return []
    const count = Math.min(data.hostPhotos.length, data.partnerPhotos.length, 4)
    return Array.from({ length: count }, (_, index) => ({
      host: data.hostPhotos[index],
      partner: data.partnerPhotos[index],
    }))
  }, [data])

  const availableTemplates = useMemo(
    () => getTemplatesForShotCount(pairs.length || 3),
    [pairs.length]
  )

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: availableTemplates.length }
    for (const template of availableTemplates) {
      const cat = getTemplateCategory(template)
      counts[cat] = (counts[cat] ?? 0) + 1
    }
    return counts
  }, [availableTemplates])

  const filteredTemplates = useMemo(
    () =>
      selectedCategory === "all"
        ? availableTemplates
        : availableTemplates.filter(
            (t) => getTemplateCategory(t) === selectedCategory
          ),
    [availableTemplates, selectedCategory]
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

  const stripMedia = useMemo<StripMediaInput>(
    () => ({ mode: "dual", pairs }),
    [pairs]
  )

  const handleSelectDesign = useCallback((designId: string) => {
    setSelectedDesignId(designId)
  }, [])

  useEffect(() => {
    if (!data || pairs.length === 0) return
    const timer = window.setTimeout(() => {
      setIsDeveloping(false)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [data, pairs.length])

  function retake() {
    sessionStorage.removeItem(DUAL_RESULT_KEY)
    window.location.href = "/booth/dual"
  }

  async function downloadDualStrip() {
    if (!data || pairs.length === 0 || isDownloading) return

    try {
      setIsDownloading(true)
      setJustDownloaded(false)

      const canvas = document.createElement("canvas")
      canvas.width = selectedTemplate.width || STRIP_2X6_WIDTH
      canvas.height = selectedTemplate.height || STRIP_2X6_HEIGHT

      const ctx = canvas.getContext("2d")
      if (!ctx) return

      await drawJpgTemplateStrip({
        ctx,
        template: selectedTemplate,
        media: { mode: "dual", pairs },
        filter: selectedFilter,
      })

      const dataUrl = canvas.toDataURL("image/jpeg", 0.95)
      const filename = `amoreframe-dual-${selectedTemplate.id}-${data.roomCode}.jpg`

      setPrintDataUrl(dataUrl)
      setPrintFilename(filename)
      setShowPrintModal(true)
    } catch (error) {
      console.error("Dual download error:", error)
      alert("We could not generate the photostrip. Please try again.")
    } finally {
      setIsDownloading(false)
    }
  }

  if (!data) {
    return (
      <main className="amoura-page flex min-h-screen items-center justify-center px-6">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-amoura-red-soft" />
          <p className="mt-4 text-amoura-muted">Loading your dual strip...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="amoura-page min-h-[100dvh] overflow-x-hidden">
      <section className="relative px-3 pb-32 pt-3 sm:px-6 sm:pt-4 lg:px-8 lg:pb-4">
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
                  Dual Mode Strip
                </p>
                <p className="text-xs text-amoura-muted">
                  {data.hostName} &amp; {data.partnerName} · {data.roomCode}
                </p>
              </div>
            </div>
          </header>

          <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(280px,0.72fr)_minmax(0,1fr)]">
            {/* Left: Full Dual Strip Preview */}
            <section className="relative flex flex-col justify-between rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/45 p-4 backdrop-blur-xl sm:p-5">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amoura-red-soft/25 bg-amoura-red/10 px-3 py-1 font-semibold text-amoura-pink">
                  Dual Strip · {selectedTemplate.slots.length}{" "}
                  {selectedTemplate.slots.length === 1 ? "Frame" : "Frames"}
                </span>
                <span className="text-amoura-muted">{selectedTemplate.name}</span>
              </div>

              <div className="relative flex h-[40dvh] min-h-[260px] items-center justify-center sm:h-[50dvh] lg:h-[calc(100dvh-11.5rem)] lg:min-h-[460px] lg:max-h-[700px]">
                <AnimatePresence mode="wait">
                  {isDeveloping || isDownloading ? (
                    <PhotoProcessingOverlay
                      key="processing"
                      label={
                        isDownloading
                          ? "Downloading your photostrip..."
                          : "Developing your dual photostrip..."
                      }
                      sublabel={
                        isDownloading
                          ? "Combining both cameras in high resolution"
                          : "Blending both partners into one frame"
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
                        fit="stage"
                        template={selectedTemplate}
                        media={stripMedia}
                        filter={selectedFilter}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* Right: 2-Step Inline Studio */}
            <aside className="flex min-w-0 flex-col rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/70 p-4 backdrop-blur-md sm:p-5 lg:h-[calc(100dvh-8.5rem)] lg:min-h-[520px] lg:max-h-[760px]">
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

              <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
                {WIZARD_STEPS[wizardStepIndex].id === "design" && (
                  <div className="space-y-3 pb-2 pt-1">
                    <CategoryTabsBar
                      categories={TEMPLATE_CATEGORIES}
                      selectedCategory={selectedCategory}
                      counts={categoryCounts}
                      onSelect={setSelectedCategory}
                      className="pb-1"
                    />

                    <StripTemplateGrid
                      templates={filteredTemplates}
                      selectedDesignId={selectedTemplate.designId}
                      categoryKey={`${pairs.length}-${selectedCategory}`}
                      media={stripMedia}
                      filter={selectedFilter}
                      onSelect={handleSelectDesign}
                      maxThumbWidthClass="max-w-[108px]"
                      checkPosition="top-right"
                    />
                  </div>
                )}

                {WIZARD_STEPS[wizardStepIndex].id === "save" && (
                  <div className="space-y-4 pb-2">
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

                    <button
                      type="button"
                      onClick={retake}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-amoura-red-soft/25 bg-black/35 px-6 py-2.5 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/50"
                    >
                      <RefreshCcw className="h-4 w-4" />
                      New Dual Session
                    </button>
                  </div>
                )}
              </div>

              {/* Desktop Pinned Action Bar (mobile uses fixed bottom thumb dock below) */}
              <div className="mt-4 hidden items-center justify-between gap-3 border-t border-white/10 pt-3 lg:flex">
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
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setWizardStepIndex(1)}
                    className="amoura-btn-primary inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
                  >
                    Next · Filter &amp; Save
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={downloadDualStrip}
                    disabled={isDownloading}
                    className="amoura-btn-primary relative inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-6 py-2.5 text-sm font-semibold shadow-[0_0_28px_rgba(194,31,58,0.45)] disabled:opacity-75"
                  >
                    {isDownloading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Downloading Photostrip...
                      </>
                    ) : justDownloaded ? (
                      <>
                        <Check className="h-4 w-4" />
                        Photostrip Saved!
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        Download Photostrip
                      </>
                    )}
                  </motion.button>
                )}
              </div>
            </aside>
          </section>
        </div>
      </section>

      {/* Mobile Fixed Thumb-Zone Action Dock — always reachable without scrolling */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-amoura-red-soft/25 bg-[#090305]/95 px-3 pt-2.5 shadow-[0_-16px_40px_rgba(0,0,0,0.65)] backdrop-blur-md lg:hidden"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
      >
        <div className="mx-auto max-w-2xl space-y-2">
          <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
            <span className="truncate font-semibold text-amoura-cream">
              {selectedTemplate.name}
            </span>
            <span className="shrink-0 text-amoura-pink">
              {selectedTemplate.slots.length}{" "}
              {selectedTemplate.slots.length === 1 ? "Frame" : "Frames"}
              {wizardStepIndex === 1 ? ` · ${selectedFilter.name}` : ""}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {wizardStepIndex === 1 ? (
              <button
                type="button"
                onClick={() => setWizardStepIndex(0)}
                aria-label="Back to strip picker"
                className="inline-flex h-[50px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-amoura-red-soft/25 bg-black/50 px-4 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/50 active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={retake}
                aria-label="New dual session"
                className="inline-flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full border border-amoura-red-soft/25 bg-black/50 text-amoura-cream transition hover:border-amoura-red-soft/50 active:scale-95"
              >
                <RefreshCcw className="h-4 w-4" />
              </button>
            )}

            {wizardStepIndex === 0 ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setWizardStepIndex(1)}
                className="amoura-btn-primary inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-[0_0_24px_rgba(194,31,58,0.45)]"
              >
                Next · Filter &amp; Save
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={downloadDualStrip}
                disabled={isDownloading}
                className="amoura-btn-primary relative inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-sm font-semibold shadow-[0_0_24px_rgba(194,31,58,0.45)] disabled:opacity-75"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Downloading Photostrip...
                  </>
                ) : justDownloaded ? (
                  <>
                    <Check className="h-4 w-4" />
                    Photostrip Saved!
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Download Photostrip
                  </>
                )}
              </motion.button>
            )}
          </div>
        </div>
      </div>

      <PrintDispenseModal
        open={showPrintModal}
        imageDataUrl={printDataUrl}
        filename={printFilename}
        templateName={selectedTemplate.name}
        modeLabel={`${data.hostName} & ${data.partnerName} · AmoreFrame Dual Strip`}
        aspectRatio={`${selectedTemplate.width} / ${selectedTemplate.height}`}
        onPrintComplete={() => {
          if (!printDataUrl) return
          const link = document.createElement("a")
          link.href = printDataUrl
          link.download = printFilename
          link.click()
          setJustDownloaded(true)
          window.setTimeout(() => setJustDownloaded(false), 2400)
        }}
        onClose={() => setShowPrintModal(false)}
        onRetake={retake}
      />
    </main>
  )
}
