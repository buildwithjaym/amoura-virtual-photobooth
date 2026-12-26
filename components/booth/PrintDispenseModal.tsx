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

  useEffect(() => {
    onPrintCompleteRef.current = onPrintComplete
  }, [onPrintComplete])

  useEffect(() => {
    if (!open || !imageDataUrl) {
      didDownloadRef.current = false
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)

    // Wait until the entire feed animation finishes before downloading
    const timer = window.setTimeout(() => {
      setPrintComplete(true)
      if (!didDownloadRef.current) {
        didDownloadRef.current = true
        onPrintCompleteRef.current?.()
      }
    }, 2350)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("keydown", onKeyDown)
      setPrintComplete(false)
      setShowShareTray(false)
      setShareFeedback(null)
      setCopiedLink(false)
    }
  }, [open, imageDataUrl, onClose])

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
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-y-auto px-4 py-6 backdrop-blur-xl"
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
            className="fixed right-4 top-4 z-50 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-amoura-cream backdrop-blur-md transition hover:border-amoura-red-soft/50 hover:bg-black/80"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex w-full max-w-[360px] flex-col items-center">
            {/* Status pill */}
            <div className="mb-4 flex min-h-[34px] items-center justify-center">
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

            {/* Printer Housing & Slit Stage */}
            <div className="relative flex w-full max-w-[332px] flex-col items-center">
              {/* Top Printer Body */}
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.96 }}
                animate={{
                  opacity: 1,
                  y: printComplete ? 0 : [0, -0.6, 0.5, 0],
                  scale: 1,
                }}
                transition={{
                  opacity: { duration: 0.25 },
                  scale: { duration: 0.3 },
                  y: printComplete
                    ? { duration: 0.2 }
                    : { duration: 0.24, repeat: 8, ease: "easeInOut" },
                }}
                className="relative z-30 w-full rounded-[1.25rem] border border-white/75 bg-gradient-to-b from-[#fbf7f7] via-[#ede4e4] to-[#cfc0c0] px-5 pb-3 pt-3 shadow-[0_20px_48px_rgba(0,0,0,0.68),inset_0_2px_0_rgba(255,255,255,0.95),inset_0_-3px_8px_rgba(0,0,0,0.16)]"
              >
                {/* Brand emblem + status LED */}
                <div className="mb-2 flex items-center justify-between px-1">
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

                {/* Recessed dark dispensing slit */}
                <div className="relative h-[16px] w-full overflow-hidden rounded-full bg-gradient-to-b from-[#040102] via-[#0d0406] to-[#261115] shadow-[inset_0_4px_7px_rgba(0,0,0,0.98),0_1px_0_rgba(255,255,255,0.75)]">
                  {/* Light sweep inside slot while printing */}
                  {!printComplete && (
                    <motion.div
                      initial={{ x: "-100%" }}
                      animate={{ x: "100%" }}
                      transition={{
                        duration: 0.9,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className="h-full w-1/3 bg-gradient-to-r from-transparent via-amoura-red-soft/55 to-transparent"
                    />
                  )}
                </div>

                {/* Tiny progress bar embedded on lower bevel */}
                <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-black/10">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 2.25, ease: [0.22, 1, 0.36, 1] }}
                    className={`h-full origin-left rounded-full transition-colors duration-300 ${
                      printComplete ? "bg-emerald-500" : "bg-[#c21f3a]"
                    }`}
                  />
                </div>
              </motion.div>

              {/* Clip Mask positioned cleanly at the exact slit exit */}
              <div className="relative z-20 -mt-[14px] flex w-full justify-center overflow-hidden pb-6 pt-0">
                {/* Realistic lip shadow cast on emerging paper */}
                <div className="pointer-events-none absolute left-1/2 top-0 z-30 h-7 w-[204px] -translate-x-1/2 bg-gradient-to-b from-black/70 via-black/25 to-transparent" />

                <motion.div
                  initial={{ y: "-102%", rotate: -1.4 }}
                  animate={{
                    y: "0%",
                    rotate: 0,
                  }}
                  transition={{
                    y: {
                      duration: 2.1,
                      ease: [0.16, 1, 0.3, 1],
                    },
                    rotate: {
                      duration: 0.55,
                      delay: 1.85,
                      ease: "easeOut",
                    },
                  }}
                  className="relative w-[178px] origin-top sm:w-[196px]"
                >
                  <motion.div
                    animate={
                      printComplete
                        ? { y: [0, 5, 0], scale: [1, 1.015, 1] }
                        : undefined
                    }
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="overflow-hidden rounded-b-sm shadow-[0_28px_56px_rgba(0,0,0,0.75)] ring-1 ring-white/15"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageDataUrl}
                      alt={`${templateName} printed photostrip`}
                      className="block aspect-[1/3] w-full select-none object-cover"
                      draggable={false}
                    />
                  </motion.div>
                </motion.div>
              </div>
            </div>

            {/* Action Buttons (enabled clearly once printing completes) */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{
                opacity: printComplete ? 1 : 0.4,
                y: printComplete ? 0 : 6,
              }}
              transition={{ duration: 0.35 }}
              className="w-full space-y-2.5"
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
