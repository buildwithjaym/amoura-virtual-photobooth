"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  Check,
  Copy,
  Download,
  RefreshCcw,
  Share2,
  X,
} from "lucide-react"

interface PrintDispenseModalProps {
  open: boolean
  imageDataUrl: string | null
  filename: string
  templateName: string
  modeLabel?: string
  aspectRatio?: string
  onPrintComplete?: () => void
  onClose: () => void
  onRetake: () => void
}

function dataUrlToFile(dataUrl: string, filename: string): File | null {
  try {
    const [header, base64] = dataUrl.split(",")
    if (!header || !base64) return null
    const mimeMatch = header.match(/data:(.*?);base64/)
    const mime = mimeMatch?.[1] || "image/jpeg"
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    return new File([bytes], filename, { type: mime })
  } catch {
    return null
  }
}

export function PrintDispenseModal({
  open,
  imageDataUrl,
  filename,
  templateName,
  modeLabel = "AmoreFrame Photostrip",
  aspectRatio = "1 / 3",
  onPrintComplete,
  onClose,
  onRetake,
}: PrintDispenseModalProps) {
  const [printComplete, setPrintComplete] = useState(false)
  const [showShareTray, setShowShareTray] = useState(false)
  const [shareFeedback, setShareFeedback] = useState<string | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const didDownloadRef = useRef(false)
  const onPrintCompleteRef = useRef(onPrintComplete)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onPrintCompleteRef.current = onPrintComplete
  }, [onPrintComplete])

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open || !imageDataUrl) {
      didDownloadRef.current = false
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current()
    }
    window.addEventListener("keydown", onKeyDown)

    // Trigger the download quickly (300ms) so saving feels instant while the strip animates
    const timer = window.setTimeout(() => {
      setPrintComplete(true)
      if (!didDownloadRef.current) {
        didDownloadRef.current = true
        onPrintCompleteRef.current?.()
      }
    }, 300)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("keydown", onKeyDown)
      setPrintComplete(false)
      setShowShareTray(false)
      setShareFeedback(null)
      setCopiedLink(false)
    }
  }, [open, imageDataUrl])

  const shareText = useMemo(
    () => `Check out my ${templateName} photostrip from AmoreFrame!`,
    [templateName]
  )

  const siteUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://www.amoreframephotobooth.site"

  async function handleShare() {
    if (!imageDataUrl) return

    const file = dataUrlToFile(imageDataUrl, filename)
    const sharePayload: ShareData = {
      title: modeLabel,
      text: shareText,
      url: siteUrl,
    }

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        if (
          file &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] })
        ) {
          await navigator.share({
            files: [file],
            title: modeLabel,
            text: shareText,
          })
          setShareFeedback("Shared!")
          window.setTimeout(() => setShareFeedback(null), 2200)
          return
        }

        await navigator.share(sharePayload)
        setShareFeedback("Shared!")
        window.setTimeout(() => setShareFeedback(null), 2200)
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return
        }
      }
    }

    setShowShareTray((prev) => !prev)
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(`${shareText} ${siteUrl}`)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      setShareFeedback("Copy not supported on this browser.")
      window.setTimeout(() => setShareFeedback(null), 2200)
    }
  }

  function handleSaveAgain() {
    if (!imageDataUrl) return
    const link = document.createElement("a")
    link.href = imageDataUrl
    link.download = filename
    link.click()
  }

  const encodedText = encodeURIComponent(shareText)
  const encodedUrl = encodeURIComponent(siteUrl)

  return (
    <AnimatePresence>
      {open && imageDataUrl && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label="Photostrip dispensing preview"
          className="fixed inset-0 z-[90] flex h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 py-3 backdrop-blur-sm sm:py-4"
          style={{
            background:
              "radial-gradient(circle at 50% 16%, rgba(194,31,58,0.48), rgba(22,4,8,0.97) 58%, rgba(4,1,2,0.995) 100%)",
          }}
        >
          {/* Close corner button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close print preview"
            className="fixed right-3 top-3 z-50 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/55 text-amoura-cream backdrop-blur-md transition hover:border-amoura-red-soft/50 hover:bg-black/80 sm:right-4 sm:top-4 sm:h-11 sm:w-11"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex h-full max-h-[820px] w-full max-w-[356px] flex-col items-center justify-between gap-2">
            {/* Status pill */}
            <div className="flex min-h-[32px] shrink-0 items-center justify-center">
              <AnimatePresence mode="wait">
                {printComplete ? (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0, scale: 0.86, y: 4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ type: "spring", stiffness: 360, damping: 24 }}
                    className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-4 py-1.5 text-xs font-semibold text-emerald-200 shadow-[0_0_26px_rgba(16,185,129,0.28)]"
                  >
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 450, damping: 18 }}
                      className="inline-flex"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </motion.span>
                    Printed &amp; Saved!
                  </motion.div>
                ) : (
                  <motion.div
                    key="printing"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="inline-flex items-center gap-2 rounded-full border border-amoura-red-soft/35 bg-amoura-red/25 px-4 py-1.5 text-xs font-semibold text-amoura-pink"
                  >
                    <span className="h-2 w-2 animate-pulse rounded-full bg-amoura-red-soft shadow-[0_0_8px_rgba(255,95,122,0.9)]" />
                    Printing your photostrip...
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Printer Housing & Slit Stage (flex-1 so it ALWAYS fits inside 100dvh with zero scroll) */}
            <div className="relative flex min-h-0 w-full max-w-[328px] flex-1 flex-col items-center justify-center">
              {/* Vibrating Printer Unit */}
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.96 }}
                animate={{
                  opacity: 1,
                  y: printComplete ? [0, -3, 0] : [0, -0.5, 0.5, 0],
                  scale: 1,
                }}
                transition={{
                  opacity: { duration: 0.16 },
                  scale: { duration: 0.18 },
                  y: printComplete
                    ? { duration: 0.26, times: [0, 0.35, 1], ease: "easeOut" }
                    : { duration: 0.14, repeat: 2, ease: "easeInOut" },
                }}
                className="relative flex max-h-full w-full flex-col items-center"
              >
                {/* Printer Body (z-10 so the emerging photostrip slides OVER the lower lip, straight out of the black slit!) */}
                <div className="relative z-10 w-full rounded-[1.35rem] border border-white/75 bg-gradient-to-b from-[#fbf7f7] via-[#ede4e4] to-[#cfc0c0] px-5 pb-4 pt-3 shadow-[0_20px_48px_rgba(0,0,0,0.68),inset_0_2px_0_rgba(255,255,255,0.95),inset_0_-3px_8px_rgba(0,0,0,0.16)]">
                  {/* Spacer matching z-40 brand row */}
                  <div aria-hidden="true" className="invisible mb-2.5 flex items-center justify-between px-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.22em]">
                      AmoreFrame Print
                    </span>
                    <span className="h-2.5 w-2.5" />
                  </div>

                  {/* Recessed dark dispensing slit */}
                  <div className="relative h-[18px] w-full overflow-hidden rounded-full bg-gradient-to-b from-[#030101] via-[#0b0305] to-[#1e0b0f] shadow-[inset_0_4px_8px_rgba(0,0,0,0.98),0_1px_0_rgba(255,255,255,0.75)]">
                    {/* Light sweep inside slot while printing */}
                    {!printComplete && (
                      <motion.div
                        initial={{ x: "-100%" }}
                        animate={{ x: "100%" }}
                      transition={{
                        duration: 0.35,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                        className="h-full w-1/3 bg-gradient-to-r from-transparent via-amoura-red-soft/55 to-transparent"
                      />
                    )}
                  </div>

                  {/* Thin progress bar embedded on lower bevel */}
                  <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-black/10">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className={`h-full origin-left rounded-full transition-colors duration-300 ${
                        printComplete ? "bg-emerald-500" : "bg-[#c21f3a]"
                      }`}
                    />
                  </div>
                </div>

                {/* Top Lip Mask (z-30): covers up to the slit opening so the paper feeds cleanly FROM INSIDE the dark slit */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[1px] top-[1px] z-30 h-[38px] rounded-t-[1.3rem] bg-gradient-to-b from-[#fbf7f7] via-[#f2ebeb] to-[#ebe2e2]"
                >
                  {/* Dark inner shadow lip right at the slit opening */}
                  <div className="absolute inset-x-5 bottom-[-4px] h-[5px] rounded-t-full bg-gradient-to-b from-[#030101] to-transparent opacity-90" />
                </div>

                {/* Brand emblem + LED sit on z-40 once so there is never double-rendered text */}
                <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between px-6 pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#5e2330]/75">
                    AmoreFrame Print
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-[#5e2330]/65">
                      {printComplete ? "Ready" : "Feed"}
                    </span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full border border-black/15 transition-colors duration-300 ${
                        printComplete
                          ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.9)]"
                          : "animate-pulse bg-[#c21f3a] shadow-[0_0_10px_rgba(194,31,58,0.9)]"
                      }`}
                    />
                  </span>
                </div>

                {/* Photostrip Feed Slot Container (z-20): top edge starts EXACTLY inside the dark slit */}
                <div
                  className="relative z-20 -mt-[42px] flex min-h-0 w-full flex-1 justify-center overflow-hidden pb-4 pt-0"
                  style={{ perspective: "900px" }}
                >
                  {/* Soft tray shadow underneath the landed strip */}
                  <motion.div
                    aria-hidden="true"
                    initial={{ opacity: 0, scaleX: 0.6 }}
                    animate={
                      printComplete
                        ? { opacity: [0, 0.6, 0.45, 0.52], scaleX: [0.6, 1.08, 0.94, 1] }
                        : { opacity: 0, scaleX: 0.6 }
                    }
                    transition={{
                      duration: 0.85,
                      times: [0, 0.5, 0.78, 1],
                      ease: "easeOut",
                    }}
                    className="pointer-events-none absolute bottom-1.5 left-1/2 h-3.5 w-[170px] -translate-x-1/2 rounded-full"
                    style={{
                      background:
                        "radial-gradient(ellipse at center, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 55%, transparent 80%)",
                    }}
                  />

                  <motion.div
                    initial={{ y: "-102%", rotate: -1 }}
                    animate={{
                      y: "0%",
                      rotate: 0,
                    }}
                    transition={{
                      y: {
                        duration: 0.38,
                        ease: [0.2, 0.95, 0.3, 1],
                      },
                      rotate: {
                        duration: 0.22,
                        delay: 0.16,
                        ease: "easeOut",
                      },
                    }}
                    className="relative flex h-[calc(100%-4.35rem)] max-h-full origin-top items-start justify-center"
                  >
                    <motion.div
                      animate={
                        printComplete
                          ? {
                              y: [0, -2, 66, 54, 60],
                              x: [0, 1, -4, 1.5, 0],
                              rotate: [0, -0.8, 3.6, -1.6, -0.7],
                              rotateX: [0, 6, -9, 4, 0],
                              scale: [1, 1.01, 1.025, 0.992, 1],
                            }
                          : { y: 0, x: 0, rotate: 0, rotateX: 0, scale: 1 }
                      }
                      transition={
                        printComplete
                          ? {
                              duration: 0.62,
                              delay: 0.1,
                              times: [0, 0.12, 0.52, 0.78, 1],
                              ease: [
                                "easeOut",
                                [0.55, 0.05, 0.85, 0.35],
                                "easeOut",
                                "easeInOut",
                              ],
                            }
                          : { duration: 0.15 }
                      }
                      style={{ transformStyle: "preserve-3d" }}
                      className={`relative h-full max-h-full overflow-hidden ring-1 ring-white/15 transition-[border-radius,box-shadow] duration-300 ${
                        printComplete
                          ? "rounded-sm shadow-[0_34px_64px_rgba(0,0,0,0.85),0_0_26px_rgba(16,185,129,0.18)]"
                          : "rounded-b-sm shadow-[0_24px_48px_rgba(0,0,0,0.75)]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageDataUrl}
                        alt={`${templateName} printed photostrip`}
                        className="block h-full max-h-full w-auto select-none object-contain"
                        style={{ aspectRatio }}
                        draggable={false}
                      />

                      {/* Soft slit shadow clipped strictly to the photostrip edges */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-0 top-0 h-7 bg-gradient-to-b from-black/55 via-black/18 to-transparent transition-opacity duration-400 ${
                          printComplete ? "opacity-0" : "opacity-100"
                        }`}
                      />

                      {/* Subtle glossy light sheen sweep as the strip lands */}
                      {printComplete && (
                        <motion.div
                          aria-hidden="true"
                          initial={{ x: "-130%", opacity: 0 }}
                          animate={{ x: "160%", opacity: [0, 0.45, 0] }}
                          transition={{
                            duration: 0.5,
                            delay: 0.3,
                            ease: "easeOut",
                          }}
                          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                        />
                      )}
                    </motion.div>
                  </motion.div>
                </div>
              </motion.div>
            </div>

            {/* Action Buttons (always pinned cleanly inside viewport) */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{
                opacity: printComplete ? 1 : 0.4,
                y: printComplete ? 0 : 6,
              }}
              transition={{ duration: 0.35 }}
              className="w-full shrink-0 space-y-2"
            >
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!printComplete}
                  onClick={handleShare}
                  className="amoura-btn-primary inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold shadow-[0_0_24px_rgba(194,31,58,0.42)] disabled:cursor-not-allowed"
                >
                  <Share2 className="h-4 w-4" />
                  {shareFeedback || "Share"}
                </button>

                <button
                  type="button"
                  disabled={!printComplete}
                  onClick={onRetake}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-amoura-red-soft/30 bg-black/50 px-4 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/60 hover:bg-black/70 disabled:cursor-not-allowed"
                >
                  <RefreshCcw className="h-4 w-4" />
                  Retake
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm font-semibold text-amoura-muted transition hover:border-white/25 hover:text-amoura-cream"
              >
                Close
              </button>

              {/* Desktop / Fallback Social Share Tray */}
              <AnimatePresence>
                {showShareTray && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: 8, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-1 grid grid-cols-2 gap-2 rounded-2xl border border-amoura-red-soft/25 bg-black/60 p-3 backdrop-blur-xl">
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 text-xs font-semibold text-amoura-cream transition hover:border-amoura-red-soft/40"
                      >
                        {copiedLink ? (
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedLink ? "Copied!" : "Copy Link"}
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveAgain}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 text-xs font-semibold text-amoura-cream transition hover:border-amoura-red-soft/40"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Save Copy
                      </button>

                      <a
                        href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] px-3 text-xs font-semibold text-amoura-cream transition hover:border-amoura-red-soft/40"
                      >
                        Share on X
                      </a>

                      <a
                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                          `${shareText} ${siteUrl}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] px-3 text-xs font-semibold text-amoura-cream transition hover:border-amoura-red-soft/40"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
