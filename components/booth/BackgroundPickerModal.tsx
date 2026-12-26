"use client"

import { useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Check, ImagePlus, Palette, Trash2, X } from "lucide-react"

export const CUSTOM_BG_STORAGE_KEY = "amoreframe_custom_bg_v1"

export type BackgroundPreset = {
  id: string
  name: string
  previewStyle: string
  canvasColor: string
  canvasGradientEnd?: string
  isLight?: boolean
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: "default",
    name: "Design Default",
    previewStyle: "linear-gradient(135deg, #2b0a12 0%, #090405 100%)",
    canvasColor: "",
  },
  {
    id: "midnight-velvet",
    name: "Midnight Velvet",
    previewStyle: "linear-gradient(160deg, #3a0c17 0%, #120508 55%, #030303 100%)",
    canvasColor: "#3a0c17",
    canvasGradientEnd: "#030303",
  },
  {
    id: "soft-blush",
    name: "Soft Blush",
    previewStyle: "linear-gradient(160deg, #fff1f5 0%, #ffe4ec 55%, #fbcfe8 100%)",
    canvasColor: "#fff1f5",
    canvasGradientEnd: "#fbcfe8",
    isLight: true,
  },
  {
    id: "pure-cream",
    name: "Pure Cream",
    previewStyle: "linear-gradient(160deg, #fdf8f0 0%, #f5ebdc 100%)",
    canvasColor: "#fdf8f0",
    canvasGradientEnd: "#f5ebdc",
    isLight: true,
  },
  {
    id: "festive-pine",
    name: "Festive Pine",
    previewStyle: "linear-gradient(160deg, #1b4332 0%, #0b2016 100%)",
    canvasColor: "#1b4332",
    canvasGradientEnd: "#071610",
  },
  {
    id: "starry-night",
    name: "Starry Night",
    previewStyle: "linear-gradient(160deg, #1c2541 0%, #050814 100%)",
    canvasColor: "#1c2541",
    canvasGradientEnd: "#050814",
  },
]

function compressBackgroundImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error("Failed to read file"))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error("Invalid image"))
      img.onload = () => {
        const maxSide = 1200
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement("canvas")
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          reject(new Error("Canvas unavailable"))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL("image/jpeg", 0.82))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function BackgroundPickerModal({
  open,
  onClose,
  selectedBgId,
  customBgImage,
  onSelectPreset,
  onUploadCustomBg,
  onClearCustomBg,
}: {
  open: boolean
  onClose: () => void
  selectedBgId: string
  customBgImage: string | null
  onSelectPreset: (id: string) => void
  onUploadCustomBg: (dataUrl: string) => void
  onClearCustomBg: () => void
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [uploadError, setUploadError] = useState("")
  const [isReading, setIsReading] = useState(false)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    try {
      setIsReading(true)
      setUploadError("")
      const compressed = await compressBackgroundImage(file)
      try {
        localStorage.setItem(CUSTOM_BG_STORAGE_KEY, compressed)
      } catch {
        // Still apply for this session even if localStorage is full
      }
      onUploadCustomBg(compressed)
      onClose()
    } catch {
      setUploadError("Could not load that image. Please try another photo.")
    } finally {
      setIsReading(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 backdrop-blur-md sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="w-full max-w-md rounded-[1.75rem] border border-amoura-red-soft/25 bg-[#120609] p-5 shadow-[0_0_60px_rgba(194,31,58,0.28)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amoura-red-soft/25 bg-amoura-red/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amoura-pink">
                  <Palette className="h-3.5 w-3.5" />
                  Background Studio
                </div>
                <h2 className="amoura-serif mt-2 text-2xl text-amoura-cream sm:text-3xl">
                  Customize Background
                </h2>
                <p className="mt-1 text-xs text-amoura-muted">
                  Pick a preset style or upload your own photo (saved only on this device).
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close background modal"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-amoura-muted transition hover:text-amoura-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {BACKGROUND_PRESETS.map((preset) => {
                const active = selectedBgId === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset.id)
                      onClose()
                    }}
                    className={`relative flex min-h-[76px] flex-col items-start justify-end overflow-hidden rounded-2xl border p-2.5 text-left transition active:scale-[0.97] ${
                      active
                        ? "border-amoura-red-soft ring-2 ring-amoura-red-soft/40"
                        : "border-white/15 hover:border-amoura-red-soft/45"
                    }`}
                    style={{ background: preset.previewStyle }}
                  >
                    {active && (
                      <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-amoura-red text-white shadow">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${
                        preset.isLight
                          ? "bg-white/80 text-stone-900"
                          : "bg-black/55 text-amoura-cream"
                      }`}
                    >
                      {preset.name}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Custom Device-Only Background Upload */}
            <div className="mt-4 rounded-2xl border border-amoura-red-soft/20 bg-black/35 p-3.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={isReading}
                  onClick={() => fileInputRef.current?.click()}
                  className="amoura-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold sm:text-sm"
                >
                  <ImagePlus className="h-4 w-4" />
                  {isReading
                    ? "Loading image..."
                    : customBgImage
                      ? "Change Device Photo"
                      : "Upload Your Own"}
                </button>

                {customBgImage && (
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem(CUSTOM_BG_STORAGE_KEY)
                      onClearCustomBg()
                    }}
                    aria-label="Remove uploaded background"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-amoura-muted transition hover:border-amoura-red-soft/50 hover:text-amoura-red-soft"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {customBgImage && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectPreset("custom")
                    onClose()
                  }}
                  className={`mt-2.5 flex w-full items-center gap-3 rounded-xl border p-2 text-left transition ${
                    selectedBgId === "custom"
                      ? "border-amoura-red-soft bg-amoura-red/15"
                      : "border-white/10 bg-white/[0.03] hover:border-amoura-red-soft/40"
                  }`}
                >
                  <img
                    src={customBgImage}
                    alt="Saved device background"
                    className="h-10 w-10 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-amoura-cream">
                      Your Device Background
                    </p>
                    <p className="text-[11px] text-amoura-muted">
                      Stored locally on this device
                    </p>
                  </div>
                  {selectedBgId === "custom" && (
                    <Check className="h-4 w-4 text-amoura-red-soft" />
                  )}
                </button>
              )}

              {uploadError && (
                <p className="mt-2 text-xs text-rose-400">{uploadError}</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
