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
  Sparkles,
} from "lucide-react"
import { BoothStepper } from "@/components/booth/BoothStepper"
import { PhotoProcessingOverlay } from "@/components/booth/PhotoProcessingOverlay"
import { PrintDispenseModal } from "@/components/booth/PrintDispenseModal"
import {
  drawJpgTemplateStrip,
  getTemplateCategory,
  getTemplatesForShotCount,
  JpgStripPreview,
  STRIP_2X6_HEIGHT,
  STRIP_2X6_WIDTH,
  TEMPLATE_CATEGORIES,
  type TemplateCategory,
} from "@/components/photostrips"
import {
  BOOTH_FILTERS,
  SINGLE_PHOTOS_STORAGE_KEY,
} from "@/lib/booth/filters"

const STORAGE_KEY = SINGLE_PHOTOS_STORAGE_KEY
const MAX_PHOTOS = 4
const ORIGINAL_FILTER = BOOTH_FILTERS[0]

export default function ResultClient() {
  const [photos, setPhotos] = useState<string[]>([])
  const [selectedDesignId, setSelectedDesignId] = useState("ny-champagne-gold")
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory>("all")
  const [loading, setLoading] = useState(true)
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
    }, 650)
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

              <div className="relative flex h-[48dvh] min-h-[320px] items-center justify-center sm:h-[56dvh] lg:h-[calc(100dvh-14.5rem)] lg:min-h-[460px] lg:max-h-[700px]">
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
                        media={{ mode: "single", photos }}
                        filter={ORIGINAL_FILTER}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* Right: Simple Preview-First Strip Picker (No extra filter step in Solo Mode) */}
            <aside className="flex min-w-0 flex-col rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/50 p-4 backdrop-blur-2xl sm:p-5 lg:h-[calc(100dvh-9.5rem)] lg:min-h-[520px] lg:max-h-[760px]">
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

              {/* Horizontal category filter pills with exact counts */}
              <div className="flex gap-2 overflow-x-auto border-b border-white/10 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {TEMPLATE_CATEGORIES.map((category) => {
                  const active = selectedCategory === category.id
                  const count = categoryCounts[category.id] ?? 0
                  if (category.id !== "all" && count === 0) return null
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setSelectedCategory(category.id)}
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

              <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
                <div className="grid grid-cols-2 gap-3 pb-2 pt-1 sm:grid-cols-3">
                  {filteredTemplates.map((template) => {
                    const active = template.designId === selectedTemplate.designId
                    return (
                      <button
                        key={template.id}
                        type="button"
                        onClick={() => setSelectedDesignId(template.designId)}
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

                        <div className="relative w-full max-w-[112px] overflow-hidden rounded-lg shadow-lg">
                          <JpgStripPreview
                            fit="thumb"
                            template={template}
                            media={{ mode: "single", photos }}
                            filter={ORIGINAL_FILTER}
                          />
                          {active && (
                            <span className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-amoura-red text-white shadow ring-2 ring-white/80">
                              <Check className="h-3.5 w-3.5" />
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
              </div>

              {/* Bottom Action Bar */}
              <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={retakePhotos}
                  className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-full border border-amoura-red-soft/25 bg-black/35 px-5 py-2.5 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/50"
                >
                  <RefreshCcw className="h-4 w-4" />
                  <span className="hidden sm:inline">Retake</span>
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
                      <motion.span
                        animate={{ y: [0, 2, 0] }}
                        transition={{
                          duration: 1.5,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="inline-flex"
                      >
                        <Download className="h-4 w-4" />
                      </motion.span>
                      Download Photostrip
                    </>
                  )}
                </motion.button>
              </div>
            </aside>
          </section>
        </div>
      </section>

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
