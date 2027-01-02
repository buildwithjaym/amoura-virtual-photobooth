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
import { BoothStepper } from "@/components/booth/BoothStepper"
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
  type StripMediaInput,
  type TemplateCategory,
} from "@/components/photostrips"
import {
  BOOTH_FILTERS,
  SINGLE_PHOTOS_STORAGE_KEY,
} from "@/lib/booth/filters"

const STORAGE_KEY = SINGLE_PHOTOS_STORAGE_KEY
const MAX_PHOTOS = 4
const ORIGINAL_FILTER = BOOTH_FILTERS[0]
const subscribeStorage = () => () => {}

export default function ResultClient() {
  const rawPhotos = useSyncExternalStore(
    subscribeStorage,
    () => sessionStorage.getItem(STORAGE_KEY),
    () => undefined
  )
  const photos = useMemo<string[]>(() => {
    if (!rawPhotos) return []
    try {
      const parsed = JSON.parse(rawPhotos)
      return Array.isArray(parsed) ? parsed.slice(0, MAX_PHOTOS) : []
    } catch {
      return []
    }
  }, [rawPhotos])
  const loading = rawPhotos === undefined
  const [selectedDesignId, setSelectedDesignId] = useState("ny-champagne-gold")
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory>("all")
  const [isDeveloping, setIsDeveloping] = useState(true)
  const [isDownloading, setIsDownloading] = useState(false)
  const [justDownloaded, setJustDownloaded] = useState(false)
  const [printDataUrl, setPrintDataUrl] = useState<string | null>(null)
  const [printFilename, setPrintFilename] = useState("amoreframe-photostrip.jpg")
  const [showPrintModal, setShowPrintModal] = useState(false)

  const availableTemplates = useMemo(
    () => getTemplatesForShotCount(photos.length || 3),
    [photos.length]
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

  const stripMedia = useMemo<StripMediaInput>(
    () => ({ mode: "single", photos }),
    [photos]
  )

  const handleSelectDesign = useCallback((designId: string) => {
    setSelectedDesignId(designId)
  }, [])

  useEffect(() => {
    if (rawPhotos === undefined) return
    if (photos.length === 0) {
      window.location.href = "/booth/single"
    }
  }, [rawPhotos, photos.length])

  useEffect(() => {
    if (loading || photos.length === 0) return
    const timer = window.setTimeout(() => {
      setIsDeveloping(false)
    }, 400)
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
      setJustDownloaded(false)

      const canvas = document.createElement("canvas")
      canvas.width = selectedTemplate.width || STRIP_2X6_WIDTH
      canvas.height = selectedTemplate.height || STRIP_2X6_HEIGHT

      const ctx = canvas.getContext("2d")
      if (!ctx) return

      await drawJpgTemplateStrip({
        ctx,
        template: selectedTemplate,
        media: { mode: "single", photos },
        filter: ORIGINAL_FILTER,
      })

      const dataUrl = canvas.toDataURL("image/jpeg", 0.95)
      const filename = `amoreframe-${selectedTemplate.id}-${Date.now()}.jpg`

      setPrintDataUrl(dataUrl)
      setPrintFilename(filename)
      setShowPrintModal(true)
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
            Preparing your photostrip...
          </p>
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
                  Memory Booth
                </p>
                <p className="text-xs text-amoura-muted">
                  Preview &amp; Download
                </p>
              </div>
            </div>
          </header>

          <div className="mt-3">
            <BoothStepper currentStepIndex={2} />
          </div>

          <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(280px,0.72fr)_minmax(0,1fr)]">
            {/* Left: Full Live Strip / Card Preview */}
            <section className="relative flex flex-col justify-between rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/45 p-4 backdrop-blur-xl sm:p-5">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amoura-red-soft/25 bg-amoura-red/10 px-3 py-1 font-semibold text-amoura-pink">
                  {selectedTemplate.slots.length}{" "}
                  {selectedTemplate.slots.length === 1 ? "Frame" : "Frames"}
                </span>
                <span className="truncate font-semibold text-amoura-cream">
                  {selectedTemplate.name}
                </span>
              </div>

              <div className="relative flex h-[40dvh] min-h-[260px] items-center justify-center sm:h-[50dvh] lg:h-[calc(100dvh-14.5rem)] lg:min-h-[460px] lg:max-h-[700px]">
                <AnimatePresence mode="wait">
                  {isDeveloping || isDownloading ? (
                    <PhotoProcessingOverlay
                      key="processing"
                      label={
                        isDownloading
                          ? "Preparing print..."
                          : "Developing your photostrip..."
                      }
                      sublabel={
                        isDownloading
                          ? "Rendering high-resolution print"
                          : "Placing your shots into the frame"
                      }
                    />
                  ) : (
                    <motion.div
                      key={selectedTemplate.id}
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.24, ease: "easeOut" }}
                      className="flex h-full w-full items-center justify-center"
                    >
                      <JpgStripPreview
                        fit="stage"
                        template={selectedTemplate}
                        media={stripMedia}
                        filter={ORIGINAL_FILTER}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* Right: Simple Preview-First Strip Picker (No extra filter step in Solo Mode) */}
            <aside className="flex min-w-0 flex-col rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/70 p-4 backdrop-blur-md sm:p-5 lg:h-[calc(100dvh-9.5rem)] lg:min-h-[520px] lg:max-h-[760px]">
              <div className="flex items-center justify-between gap-2 pb-2.5">
                <div>
                  <h1 className="amoura-serif text-2xl leading-none text-amoura-cream sm:text-3xl">
                    Pick your frame
                  </h1>
                  <p className="mt-1 text-xs text-amoura-muted">
                    Tap any design to preview it on the left before saving.
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-amoura-muted">
                  {filteredTemplates.length} styles
                </span>
              </div>

              {/* Horizontal scrollable category filter pills with arrow controls */}
              <CategoryTabsBar
                categories={TEMPLATE_CATEGORIES}
                selectedCategory={selectedCategory}
                counts={categoryCounts}
                onSelect={setSelectedCategory}
                className="border-b border-white/10 pb-3"
              />

              <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
                <StripTemplateGrid
                  templates={filteredTemplates}
                  selectedDesignId={selectedTemplate.designId}
                  categoryKey={`${photos.length}-${selectedCategory}`}
                  media={stripMedia}
                  filter={ORIGINAL_FILTER}
                  onSelect={handleSelectDesign}
                  maxThumbWidthClass="max-w-[112px]"
                  checkPosition="bottom-right"
                />
              </div>

              {/* Desktop Pinned Action Bar (mobile uses fixed bottom thumb dock below) */}
              <div className="mt-4 hidden items-center gap-3 border-t border-white/10 pt-3 lg:flex">
                <button
                  type="button"
                  onClick={retakePhotos}
                  className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-full border border-amoura-red-soft/25 bg-black/35 px-5 py-2.5 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/50"
                >
                  <RefreshCcw className="h-4 w-4" />
                  <span>Retake</span>
                </button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className="amoura-btn-primary relative inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-6 py-2.5 text-sm font-semibold shadow-[0_0_28px_rgba(194,31,58,0.45)] disabled:opacity-75"
                >
                  {isDownloading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Preparing Print...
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
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={retakePhotos}
              aria-label="Retake photos"
              className="inline-flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full border border-amoura-red-soft/25 bg-black/50 text-amoura-cream transition hover:border-amoura-red-soft/50 active:scale-95"
            >
              <RefreshCcw className="h-4 w-4" />
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleDownload}
              disabled={isDownloading}
              className="amoura-btn-primary relative inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-sm font-semibold shadow-[0_0_24px_rgba(194,31,58,0.45)] disabled:opacity-75"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Preparing Print...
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
          </div>
        </div>
      </div>

      <PrintDispenseModal
        open={showPrintModal}
        imageDataUrl={printDataUrl}
        filename={printFilename}
        templateName={selectedTemplate.name}
        modeLabel="AmoreFrame Photostrip"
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
        onRetake={retakePhotos}
      />
    </main>
  )
}
