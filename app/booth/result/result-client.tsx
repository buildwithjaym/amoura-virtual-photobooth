"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowLeft,
  Check,
  Download,
  Loader2,
  Palette,
  RefreshCcw,
  Rows3,
  Sparkles,
} from "lucide-react"
import {
  BACKGROUND_PRESETS,
  BackgroundPickerModal,
  CUSTOM_BG_STORAGE_KEY,
  type BackgroundPreset,
} from "@/components/booth/BackgroundPickerModal"
import { BoothStepper } from "@/components/booth/BoothStepper"
import { PhotoProcessingOverlay } from "@/components/booth/PhotoProcessingOverlay"
import {
  BOOTH_FILTERS,
  SINGLE_PHOTOS_STORAGE_KEY,
  type FilterOption as SharedFilterOption,
} from "@/lib/booth/filters"

type BaseDesign = {
  id: string
  name: string
  subtitle: string
  brand: string
  palette: string[]
  backgroundClass: string
  outerBorderClass: string
  photoFrameClass: string
  titleClass: string
  subtitleClass: string
}

type StripDesign = BaseDesign & {
  kind: "strip"
  accent: string
  canvas: {
    background: string
    border: string
    photoBorder: string
    text: string
    mutedText: string
    accent: string
    decoration:
    | "noir"
    | "romance"
    | "vintage"
    | "barkada"
    | "white"
    | "midnight"
    | "kawaii"
    | "retro"
    | "christmas"
    | "winter"
    | "theater"
    | "lace"
    | "polka"
    | "receipt"
    | "spotify-dark"
    | "spotify-light"
    | "pearl"
    | "film35"
  }
}

type CardDesign = BaseDesign & {
  kind: "card"
  typeLabel: string
  hp: number
  moveName: string
  moveDamage: number
  moveDescription: string
  rarity: string
  holoGradient: string[]
  canvas: {
    background: string
    border: string
    photoBorder: string
    text: string
    mutedText: string
    accent: string
  }
}

type DesignOption = StripDesign | CardDesign

type FilterOption = SharedFilterOption

type StickerSlot = "topLeft" | "topRight" | "bottomLeft" | "bottomRight"
type StickerMap = Partial<Record<StickerSlot, string>>

type WizardStep = "design" | "style" | "finish"

const STORAGE_KEY = SINGLE_PHOTOS_STORAGE_KEY
const MAX_PHOTOS = 4
const MAX_CAPTION = 50

const STRIP_WIDTH = 900
const PHOTO_WIDTH = 760
const PHOTO_HEIGHT = 560
const TOP_PADDING = 110
const GAP = 34
const BOTTOM_PADDING_WITH_CAPTION = 190
const BOTTOM_PADDING_NO_CAPTION = 128

function getStripHeight(photoCount: number, hasCaption = true) {
  const count = Math.max(1, Math.min(MAX_PHOTOS, photoCount))
  const bottomPad = hasCaption ? BOTTOM_PADDING_WITH_CAPTION : BOTTOM_PADDING_NO_CAPTION
  return (
    TOP_PADDING +
    PHOTO_HEIGHT * count +
    GAP * (count - 1) +
    bottomPad
  )
}

const CARD_WIDTH = 760
const CARD_HEIGHT = 1120

const STICKER_SLOTS: StickerSlot[] = [
  "topLeft",
  "topRight",
  "bottomLeft",
  "bottomRight",
]

const WIZARD_STEPS: { id: WizardStep; label: string }[] = [
  { id: "design", label: "Design" },
  { id: "style", label: "Style" },
  { id: "finish", label: "Save" },
]

const STEP_TITLES: Record<WizardStep, string> = {
  design: "Pick your design",
  style: "Filter & Background",
  finish: "Caption & Download",
}

const STRIP_DESIGNS: StripDesign[] = [
  {
    kind: "strip",
    id: "film-35mm",
    name: "35mm Film",
    subtitle: "Authentic black film with white sprockets.",
    brand: "AmoreFrame",
    accent: "FILM 400",
    palette: ["#080808", "#f4f4f5", "#27272a", "#ffffff"],
    backgroundClass: "bg-[#080808]",
    outerBorderClass: "border-zinc-800",
    photoFrameClass: "",
    titleClass: "text-zinc-100",
    subtitleClass: "text-zinc-400",
    canvas: {
      background: "#080808",
      border: "#18181b",
      photoBorder: "#080808",
      text: "#f4f4f5",
      mutedText: "#a1a1aa",
      accent: "#e4e4e7",
      decoration: "film35",
    },
  },
  {
    kind: "strip",
    id: "theater-ticket",
    name: "Theater Ticket",
    subtitle: "Vintage cinema showtime ticket.",
    brand: "AmoreFrame",
    accent: "★ SAVE THE BEST MOMENT ★",
    palette: ["#fdf8f0", "#7c1118", "#3d080c", "#e6d8c3"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#fdf8f0,#f7efe2,#fdf8f0)]",
    outerBorderClass: "border-[#7c1118]/80",
    photoFrameClass:
      "border-[#7c1118] shadow-[0_10px_24px_rgba(124,17,24,0.18)]",
    titleClass: "text-[#7c1118]",
    subtitleClass: "text-[#9f1d26]",
    canvas: {
      background: "#fdf8f0",
      border: "#7c1118",
      photoBorder: "#7c1118",
      text: "#5c0a10",
      mutedText: "#9f1d26",
      accent: "#7c1118",
      decoration: "theater",
    },
  },
  {
    kind: "strip",
    id: "crimson-lace",
    name: "Crimson Lace",
    subtitle: "Ornate vintage lace on deep velvet.",
    brand: "AmoreFrame",
    accent: "Live in the moment",
    palette: ["#5a0b15", "#fdf6f0", "#8c1d2b", "#f3a2b1"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#6b0f1b_0%,#42070e_60%,#260307_100%)]",
    outerBorderClass: "border-[#f5e7df]/55",
    photoFrameClass:
      "border-dashed border-white/90 shadow-[0_12px_28px_rgba(0,0,0,0.45)]",
    titleClass: "text-[#fdf6f0]",
    subtitleClass: "text-rose-200",
    canvas: {
      background: "#4a0810",
      border: "#f5e7df",
      photoBorder: "#ffffff",
      text: "#fdf6f0",
      mutedText: "#fecdd3",
      accent: "#fdf6f0",
      decoration: "lace",
    },
  },
  {
    kind: "strip",
    id: "nowstalgia-polka",
    name: "Polka Nostalgia",
    subtitle: "Classic cream & ink polka dots.",
    brand: "Nowstalgia",
    accent: "★",
    palette: ["#fbf7ef", "#1c1917", "#e7e0d2", "#57534e"],
    backgroundClass:
      "bg-[#fbf7ef] bg-[radial-gradient(#1c1917_1.6px,transparent_1.6px)] [background-size:14px_14px]",
    outerBorderClass: "border-stone-800/75",
    photoFrameClass:
      "border-stone-900 shadow-[0_10px_24px_rgba(0,0,0,0.16)]",
    titleClass: "text-stone-900",
    subtitleClass: "text-stone-600",
    canvas: {
      background: "#fbf7ef",
      border: "#1c1917",
      photoBorder: "#1c1917",
      text: "#1c1917",
      mutedText: "#57534e",
      accent: "#1c1917",
      decoration: "polka",
    },
  },
  {
    kind: "strip",
    id: "bill-receipt",
    name: "Photo Receipt",
    subtitle: "1 x Memory · Priceless thermal slip.",
    brand: "BILL · PHOTO · BOOTH",
    accent: "THANK YOU, COME AGAIN",
    palette: ["#f3f4f6", "#111827", "#6b7280", "#ffffff"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#f8fafc,#f1f5f9,#e2e8f0)]",
    outerBorderClass: "border-neutral-400/80",
    photoFrameClass:
      "border-neutral-900 shadow-[0_8px_18px_rgba(0,0,0,0.12)]",
    titleClass: "text-neutral-900 font-mono",
    subtitleClass: "text-neutral-600 font-mono",
    canvas: {
      background: "#f5f5f4",
      border: "#262626",
      photoBorder: "#171717",
      text: "#171717",
      mutedText: "#525252",
      accent: "#171717",
      decoration: "receipt",
    },
  },
  {
    kind: "strip",
    id: "spotify-noir",
    name: "Now Playing Dark",
    subtitle: "Music player strip with controls.",
    brand: "AmoreFrame",
    accent: "I Wanna Be Yours",
    palette: ["#18181b", "#27272a", "#ff5f7a", "#ffffff"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#27272a,#18181b,#09090b)]",
    outerBorderClass: "border-white/25",
    photoFrameClass:
      "border-white/80 shadow-[0_14px_30px_rgba(0,0,0,0.45)]",
    titleClass: "text-white",
    subtitleClass: "text-zinc-400",
    canvas: {
      background: "#18181b",
      border: "#3f3f46",
      photoBorder: "#f4f4f5",
      text: "#ffffff",
      mutedText: "#a1a1aa",
      accent: "#ff5f7a",
      decoration: "spotify-dark",
    },
  },
  {
    kind: "strip",
    id: "spotify-cream",
    name: "Now Playing Cream",
    subtitle: "Minimalist white player strip.",
    brand: "AmoreFrame",
    accent: "Your Love · 2:44",
    palette: ["#fafafa", "#e5e5e5", "#171717", "#737373"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#ffffff,#f4f4f5,#e4e4e7)]",
    outerBorderClass: "border-zinc-300",
    photoFrameClass:
      "border-zinc-900/90 shadow-[0_10px_24px_rgba(0,0,0,0.12)]",
    titleClass: "text-zinc-900",
    subtitleClass: "text-zinc-500",
    canvas: {
      background: "#fafafa",
      border: "#d4d4d8",
      photoBorder: "#18181b",
      text: "#18181b",
      mutedText: "#71717a",
      accent: "#18181b",
      decoration: "spotify-light",
    },
  },
  {
    kind: "strip",
    id: "pearl-ribbon",
    name: "Pearl & Ribbon",
    subtitle: "Pearl-beaded frames & soundwave.",
    brand: "AmoreFrame",
    accent: "Your Love",
    palette: ["#6b0f1b", "#f8d7de", "#ffffff", "#c21f3a"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#8f1d2c_0%,#4e0a13_55%,#210408_100%)]",
    outerBorderClass: "border-rose-200/60",
    photoFrameClass:
      "border-dotted border-[#fff5f7] shadow-[0_14px_30px_rgba(0,0,0,0.4)]",
    titleClass: "text-[#fff5f7]",
    subtitleClass: "text-rose-200",
    canvas: {
      background: "#4e0a13",
      border: "#fecdd3",
      photoBorder: "#fff5f7",
      text: "#fff5f7",
      mutedText: "#fda4af",
      accent: "#fff5f7",
      decoration: "pearl",
    },
  },
  {
    kind: "strip",
    id: "noir-date",
    name: "Noir Date",
    subtitle: "Cinematic, bold, and undeniably classic.",
    brand: "AmoreFrame",
    accent: "♥",
    palette: ["#070707", "#e85d75", "#242424", "#f5e7e7"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#44101a_0%,#13080d_42%,#030303_100%)]",
    outerBorderClass: "border-rose-900/70",
    photoFrameClass:
      "border-rose-300/20 shadow-[0_18px_40px_rgba(0,0,0,0.48)]",
    titleClass: "text-rose-100",
    subtitleClass: "text-rose-300",
    canvas: {
      background: "#070707",
      border: "#7f1d1d",
      photoBorder: "#881337",
      text: "#ffe4e6",
      mutedText: "#fda4af",
      accent: "#fb7185",
      decoration: "noir",
    },
  },
  {
    kind: "strip",
    id: "soft-romance",
    name: "Soft Romance",
    subtitle: "Warm, tender, and full of love.",
    brand: "AmoreFrame",
    accent: "♥",
    palette: ["#ffd6e3", "#fff4f7", "#f9a8d4", "#e85d75"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#ffe4ee_0%,#fff7fa_42%,#ffd1df_100%)]",
    outerBorderClass: "border-pink-200/90",
    photoFrameClass:
      "border-white shadow-[0_14px_35px_rgba(190,24,93,0.16)]",
    titleClass: "text-rose-900",
    subtitleClass: "text-rose-700",
    canvas: {
      background: "#fff1f5",
      border: "#f9a8d4",
      photoBorder: "#ffffff",
      text: "#881337",
      mutedText: "#be185d",
      accent: "#e11d48",
      decoration: "romance",
    },
  },
  {
    kind: "strip",
    id: "vintage-film",
    name: "Vintage Film",
    subtitle: "Timeless grain, real film nostalgia.",
    brand: "AmoreFrame",
    accent: "✦",
    palette: ["#e8d2aa", "#c8a46f", "#5c3212", "#f4e5c7"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#ead7b7,#d7bc91,#efdcbc)]",
    outerBorderClass: "border-amber-800/40",
    photoFrameClass:
      "border-amber-950/20 shadow-[0_14px_32px_rgba(92,52,18,0.22)]",
    titleClass: "text-amber-950",
    subtitleClass: "text-amber-900",
    canvas: {
      background: "#dfc39a",
      border: "#92400e",
      photoBorder: "#78350f",
      text: "#451a03",
      mutedText: "#78350f",
      accent: "#92400e",
      decoration: "vintage",
    },
  },
  {
    kind: "strip",
    id: "barkada-fun",
    name: "Barkada Fun",
    subtitle: "Vibrant, playful, and made for memories.",
    brand: "AmoreFrame",
    accent: "✿",
    palette: ["#ff7a30", "#7ac957", "#6ecbff", "#ffd84d", "#c77dff"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#fff6ab_0%,#fffef1_36%,#ffbf83_100%)]",
    outerBorderClass: "border-orange-200/90",
    photoFrameClass:
      "border-white shadow-[0_12px_28px_rgba(234,88,12,0.18)]",
    titleClass: "text-orange-950",
    subtitleClass: "text-orange-700",
    canvas: {
      background: "#fff7d1",
      border: "#fb923c",
      photoBorder: "#ffffff",
      text: "#431407",
      mutedText: "#c2410c",
      accent: "#f97316",
      decoration: "barkada",
    },
  },
  {
    kind: "strip",
    id: "pure-white",
    name: "Pure White",
    subtitle: "Clean, minimal, and elegantly yours.",
    brand: "AmoreFrame",
    accent: "♥",
    palette: ["#ffffff", "#f2f2f2", "#d4d4d4", "#111111"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#ffffff,#f8f7f4,#f1eee8)]",
    outerBorderClass: "border-neutral-300/90",
    photoFrameClass:
      "border-neutral-200 shadow-[0_14px_32px_rgba(0,0,0,0.12)]",
    titleClass: "text-neutral-900",
    subtitleClass: "text-neutral-500",
    canvas: {
      background: "#fafaf9",
      border: "#d4d4d4",
      photoBorder: "#e5e5e5",
      text: "#171717",
      mutedText: "#737373",
      accent: "#111111",
      decoration: "white",
    },
  },
  {
    kind: "strip",
    id: "midnight-luxe",
    name: "Midnight Luxe",
    subtitle: "Dark, luxe, and perfect for night owls.",
    brand: "AmoreFrame",
    accent: "☾",
    palette: ["#080808", "#1f1117", "#5a2a2a", "#d6a85f"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#352713_0%,#141016_40%,#050505_100%)]",
    outerBorderClass: "border-amber-500/35",
    photoFrameClass:
      "border-amber-300/20 shadow-[0_18px_40px_rgba(0,0,0,0.48)]",
    titleClass: "text-amber-100",
    subtitleClass: "text-amber-300",
    canvas: {
      background: "#09090b",
      border: "#b45309",
      photoBorder: "#fbbf24",
      text: "#fef3c7",
      mutedText: "#fcd34d",
      accent: "#f59e0b",
      decoration: "midnight",
    },
  },
  {
    kind: "strip",
    id: "kawaii-love",
    name: "Kawaii Love",
    subtitle: "Cute, soft, and sweet like a sticker diary.",
    brand: "AmoreFrame",
    accent: "♡",
    palette: ["#ffc7e1", "#fff1f8", "#c7d2fe", "#f9a8d4"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#ffd8eb_0%,#fff4fa_45%,#dbe4ff_100%)]",
    outerBorderClass: "border-pink-200/80",
    photoFrameClass:
      "border-white shadow-[0_14px_35px_rgba(236,72,153,0.14)]",
    titleClass: "text-pink-900",
    subtitleClass: "text-pink-600",
    canvas: {
      background: "#fff0f7",
      border: "#f9a8d4",
      photoBorder: "#ffffff",
      text: "#831843",
      mutedText: "#db2777",
      accent: "#ec4899",
      decoration: "kawaii",
    },
  },
  {
    kind: "strip",
    id: "retro-pop",
    name: "Retro Pop",
    subtitle: "Bright, funky, and fun for barkada shots.",
    brand: "AmoreFrame",
    accent: "★",
    palette: ["#ff5b45", "#ffd447", "#3ecf8e", "#5bbcff"],
    backgroundClass:
      "bg-[linear-gradient(135deg,#ffdf6e,#ff8f70_45%,#6ee7b7)]",
    outerBorderClass: "border-yellow-300/70",
    photoFrameClass:
      "border-white shadow-[0_12px_30px_rgba(255,91,69,0.2)]",
    titleClass: "text-zinc-950",
    subtitleClass: "text-zinc-800",
    canvas: {
      background: "#ffd866",
      border: "#f97316",
      photoBorder: "#ffffff",
      text: "#18181b",
      mutedText: "#7c2d12",
      accent: "#ef4444",
      decoration: "retro",
    },
  },
  {
    kind: "strip",
    id: "golden-hour",
    name: "Golden Hour",
    subtitle: "Sunset warmth for a timeless glow.",
    brand: "AmoreFrame",
    accent: "☀",
    palette: ["#ff9a56", "#ffce54", "#a83279", "#3a1c47"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#3a1c47,#a83279_45%,#ff9a56_85%,#ffce54)]",
    outerBorderClass: "border-orange-300/60",
    photoFrameClass:
      "border-amber-100/30 shadow-[0_16px_36px_rgba(168,50,121,0.28)]",
    titleClass: "text-amber-50",
    subtitleClass: "text-orange-200",
    canvas: {
      background: "#3a1c47",
      border: "#ff9a56",
      photoBorder: "#ffce54",
      text: "#fff7ed",
      mutedText: "#fed7aa",
      accent: "#ff9a56",
      decoration: "vintage",
    },
  },
  {
    kind: "strip",
    id: "ocean-breeze",
    name: "Ocean Breeze",
    subtitle: "Cool blues for a calm, clean look.",
    brand: "AmoreFrame",
    accent: "❋",
    palette: ["#e0f7fa", "#4fc3f7", "#0277bd", "#ffffff"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#f0fbff,#dff3fb,#cdeaf7)]",
    outerBorderClass: "border-sky-300/80",
    photoFrameClass: "border-white shadow-[0_14px_32px_rgba(2,119,189,0.16)]",
    titleClass: "text-sky-950",
    subtitleClass: "text-sky-600",
    canvas: {
      background: "#f0fbff",
      border: "#38bdf8",
      photoBorder: "#ffffff",
      text: "#0c4a6e",
      mutedText: "#0369a1",
      accent: "#0284c7",
      decoration: "white",
    },
  },
  {
    kind: "strip",
    id: "cherry-blossom",
    name: "Cherry Blossom",
    subtitle: "Soft pastel petals, springtime feel.",
    brand: "AmoreFrame",
    accent: "❀",
    palette: ["#ffe3ec", "#ffb6c9", "#c9e4b5", "#fff9f2"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#fff0f4_0%,#ffe3ec_45%,#f4f9ec_100%)]",
    outerBorderClass: "border-rose-200/80",
    photoFrameClass: "border-white shadow-[0_12px_28px_rgba(255,182,201,0.3)]",
    titleClass: "text-rose-800",
    subtitleClass: "text-rose-500",
    canvas: {
      background: "#fff0f4",
      border: "#ffb6c9",
      photoBorder: "#ffffff",
      text: "#831843",
      mutedText: "#be185d",
      accent: "#f472b6",
      decoration: "kawaii",
    },
  },
  {
    kind: "strip",
    id: "crimson-velvet",
    name: "Crimson Velvet",
    subtitle: "Deep AmoreFrame signature crimson-noir.",
    brand: "AmoreFrame",
    accent: "♥",
    palette: ["#4b0916", "#c21f3a", "#ff5f7a", "#f8eeee"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#5b0c1c_0%,#24060d_52%,#0b0305_100%)]",
    outerBorderClass: "border-amoura-red-soft/45",
    photoFrameClass:
      "border-amoura-pink/35 shadow-[0_16px_36px_rgba(194,31,58,0.28)]",
    titleClass: "text-amoura-cream",
    subtitleClass: "text-amoura-pink",
    canvas: {
      background: "#1c050a",
      border: "#c21f3a",
      photoBorder: "#f3a2b1",
      text: "#f8eeee",
      mutedText: "#f3a2b1",
      accent: "#ff5f7a",
      decoration: "romance",
    },
  },
  {
    kind: "strip",
    id: "rose-gold-luxe",
    name: "Rose Gold Luxe",
    subtitle: "Warm champagne-blush & gilded glow.",
    brand: "AmoreFrame",
    accent: "✦",
    palette: ["#230e14", "#e6b8a2", "#f3a2b1", "#f6e7df"],
    backgroundClass:
      "bg-[linear-gradient(160deg,#2a1017_0%,#15070b_55%,#090305_100%)]",
    outerBorderClass: "border-amber-200/40",
    photoFrameClass:
      "border-amber-100/40 shadow-[0_14px_30px_rgba(230,184,162,0.18)]",
    titleClass: "text-amber-50",
    subtitleClass: "text-rose-200",
    canvas: {
      background: "#1a090e",
      border: "#e6b8a2",
      photoBorder: "#f6e7df",
      text: "#fef3c7",
      mutedText: "#f3a2b1",
      accent: "#e6b8a2",
      decoration: "noir",
    },
  },
  {
    kind: "strip",
    id: "espresso-film",
    name: "Espresso Film",
    subtitle: "Warm analog film & cream borders.",
    brand: "AmoreFrame",
    accent: "●",
    palette: ["#261812", "#d8c3a5", "#a47148", "#f6e7df"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#261812,#170e0b,#0d0705)]",
    outerBorderClass: "border-amber-800/60",
    photoFrameClass:
      "border-[#f6e7df]/85 shadow-[0_14px_32px_rgba(0,0,0,0.45)]",
    titleClass: "text-[#f6e7df]",
    subtitleClass: "text-amber-200/80",
    canvas: {
      background: "#1b100c",
      border: "#a47148",
      photoBorder: "#f6e7df",
      text: "#f6e7df",
      mutedText: "#d8c3a5",
      accent: "#d8c3a5",
      decoration: "vintage",
    },
  },
  {
    kind: "strip",
    id: "y2k-cyber",
    name: "Y2K Cyber",
    subtitle: "Glossy plum & electric starlight.",
    brand: "AmoreFrame",
    accent: "★",
    palette: ["#1e0a24", "#ff5f7a", "#c084fc", "#f8eeee"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#3b1146_0%,#190720_55%,#09030e_100%)]",
    outerBorderClass: "border-fuchsia-400/45",
    photoFrameClass:
      "border-fuchsia-300/45 shadow-[0_14px_34px_rgba(192,132,252,0.22)]",
    titleClass: "text-fuchsia-50",
    subtitleClass: "text-pink-300",
    canvas: {
      background: "#190720",
      border: "#e879f9",
      photoBorder: "#f0abfc",
      text: "#fdf4ff",
      mutedText: "#f9a8d4",
      accent: "#ff5f7a",
      decoration: "retro",
    },
  },
  {
    kind: "strip",
    id: "christmas-eve",
    name: "Christmas Eve",
    subtitle: "Pine green, holly red & warm gold.",
    brand: "AmoreFrame",
    accent: "🎄",
    palette: ["#0f291e", "#b91c1c", "#fbbf24", "#fef3c7"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#1b4332_0%,#0f291e_55%,#071610_100%)]",
    outerBorderClass: "border-amber-400/50",
    photoFrameClass:
      "border-amber-200/70 shadow-[0_14px_32px_rgba(0,0,0,0.45)]",
    titleClass: "text-amber-100",
    subtitleClass: "text-emerald-200",
    canvas: {
      background: "#0f291e",
      border: "#fbbf24",
      photoBorder: "#fde68a",
      text: "#fef3c7",
      mutedText: "#a7f3d0",
      accent: "#f87171",
      decoration: "christmas",
    },
  },
  {
    kind: "strip",
    id: "candy-cane",
    name: "Candy Cane",
    subtitle: "Peppermint cream & festive crimson.",
    brand: "AmoreFrame",
    accent: "★",
    palette: ["#fff5f5", "#dc2626", "#fecaca", "#7f1d1d"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#fff5f5,#ffe4e6,#fecdd3)]",
    outerBorderClass: "border-red-500/70",
    photoFrameClass:
      "border-red-600/80 shadow-[0_12px_28px_rgba(220,38,38,0.18)]",
    titleClass: "text-red-900",
    subtitleClass: "text-red-600",
    canvas: {
      background: "#fff5f5",
      border: "#dc2626",
      photoBorder: "#ef4444",
      text: "#7f1d1d",
      mutedText: "#b91c1c",
      accent: "#dc2626",
      decoration: "christmas",
    },
  },
  {
    kind: "strip",
    id: "winter-wonderland",
    name: "Winter Snow",
    subtitle: "Icy glacier blue & frosted snow.",
    brand: "AmoreFrame",
    accent: "❄️",
    palette: ["#e0f2fe", "#7dd3fc", "#0369a1", "#ffffff"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#f0f9ff_0%,#e0f2fe_50%,#bae6fd_100%)]",
    outerBorderClass: "border-sky-300/80",
    photoFrameClass:
      "border-white shadow-[0_12px_30px_rgba(14,165,233,0.18)]",
    titleClass: "text-sky-950",
    subtitleClass: "text-sky-700",
    canvas: {
      background: "#e0f2fe",
      border: "#38bdf8",
      photoBorder: "#ffffff",
      text: "#0c4a6e",
      mutedText: "#0284c7",
      accent: "#0369a1",
      decoration: "winter",
    },
  },
  {
    kind: "strip",
    id: "cozy-cocoa",
    name: "Hot Cocoa",
    subtitle: "Spiced mocha & marshmallow cream.",
    brand: "AmoreFrame",
    accent: "☕",
    palette: ["#3b2314", "#8b5a2b", "#f5ebe0", "#d6ccc2"],
    backgroundClass:
      "bg-[linear-gradient(160deg,#4a2c1a_0%,#2b180e_60%,#1a0e07_100%)]",
    outerBorderClass: "border-amber-200/35",
    photoFrameClass:
      "border-[#f5ebe0]/90 shadow-[0_14px_30px_rgba(0,0,0,0.45)]",
    titleClass: "text-[#f5ebe0]",
    subtitleClass: "text-amber-200/80",
    canvas: {
      background: "#2b180e",
      border: "#d4a373",
      photoBorder: "#f5ebe0",
      text: "#f5ebe0",
      mutedText: "#e6ccb2",
      accent: "#ddb892",
      decoration: "winter",
    },
  },
  {
    kind: "strip",
    id: "december-nights",
    name: "December Nights",
    subtitle: "Midnight navy, silver frost & stars.",
    brand: "AmoreFrame",
    accent: "✦",
    palette: ["#0b132b", "#1c2541", "#94a3b8", "#e2e8f0"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#1c2541_0%,#0b132b_55%,#050814_100%)]",
    outerBorderClass: "border-slate-300/40",
    photoFrameClass:
      "border-slate-200/50 shadow-[0_14px_34px_rgba(148,163,184,0.18)]",
    titleClass: "text-slate-100",
    subtitleClass: "text-sky-200",
    canvas: {
      background: "#0b132b",
      border: "#94a3b8",
      photoBorder: "#cbd5e1",
      text: "#f1f5f9",
      mutedText: "#93c5fd",
      accent: "#e2e8f0",
      decoration: "winter",
    },
  },
  {
    kind: "strip",
    id: "santa-velvet",
    name: "Santa Velvet",
    subtitle: "Holiday crimson with snowy trim.",
    brand: "AmoreFrame",
    accent: "🎁",
    palette: ["#7f1d1d", "#dc2626", "#ffffff", "#fef2f2"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#b91c1c_0%,#7f1d1d_55%,#450a0a_100%)]",
    outerBorderClass: "border-white/70",
    photoFrameClass:
      "border-white shadow-[0_14px_30px_rgba(0,0,0,0.38)]",
    titleClass: "text-white",
    subtitleClass: "text-red-100",
    canvas: {
      background: "#7f1d1d",
      border: "#ffffff",
      photoBorder: "#ffffff",
      text: "#ffffff",
      mutedText: "#fecaca",
      accent: "#fde047",
      decoration: "christmas",
    },
  },
  {
    kind: "strip",
    id: "gingerbread-hug",
    name: "Gingerbread",
    subtitle: "Warm caramel & sugar icing borders.",
    brand: "AmoreFrame",
    accent: "🍪",
    palette: ["#8c5327", "#b07d4f", "#fff8f0", "#f87171"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#9c6644,#7f5539,#582f0e)]",
    outerBorderClass: "border-[#fff8f0]/70",
    photoFrameClass:
      "border-[#fff8f0] shadow-[0_12px_28px_rgba(0,0,0,0.3)]",
    titleClass: "text-[#fff8f0]",
    subtitleClass: "text-amber-100",
    canvas: {
      background: "#7f5539",
      border: "#fff8f0",
      photoBorder: "#fff8f0",
      text: "#fff8f0",
      mutedText: "#fde68a",
      accent: "#fca5a5",
      decoration: "christmas",
    },
  },
  {
    kind: "strip",
    id: "frosted-pine",
    name: "Frosted Pine",
    subtitle: "Sage evergreen & champagne frost.",
    brand: "AmoreFrame",
    accent: "❅",
    palette: ["#1e3a2f", "#52796f", "#cad2c5", "#ffffff"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#354f52,#2f3e46,#1b262c)]",
    outerBorderClass: "border-emerald-200/45",
    photoFrameClass:
      "border-[#cad2c5] shadow-[0_14px_30px_rgba(0,0,0,0.35)]",
    titleClass: "text-[#edf6f9]",
    subtitleClass: "text-emerald-200",
    canvas: {
      background: "#2f3e46",
      border: "#cad2c5",
      photoBorder: "#edf6f9",
      text: "#edf6f9",
      mutedText: "#a7f3d0",
      accent: "#d8f3dc",
      decoration: "winter",
    },
  },
  {
    kind: "strip",
    id: "new-years-eve",
    name: "New Year Gold",
    subtitle: "Obsidian night & champagne sparkle.",
    brand: "AmoreFrame",
    accent: "🥂",
    palette: ["#09090b", "#eab308", "#fef08a", "#ffffff"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#27272a_0%,#09090b_55%,#000000_100%)]",
    outerBorderClass: "border-yellow-400/55",
    photoFrameClass:
      "border-yellow-200/75 shadow-[0_14px_34px_rgba(234,179,8,0.2)]",
    titleClass: "text-yellow-100",
    subtitleClass: "text-yellow-300",
    canvas: {
      background: "#09090b",
      border: "#eab308",
      photoBorder: "#fef08a",
      text: "#fef9c3",
      mutedText: "#fde047",
      accent: "#facc15",
      decoration: "midnight",
    },
  },
  {
    kind: "strip",
    id: "matcha-latte",
    name: "Matcha Cream",
    subtitle: "Soft matcha & oatmilk minimal.",
    brand: "AmoreFrame",
    accent: "🍵",
    palette: ["#e9f5db", "#97a97c", "#718355", "#fefae0"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#f4f9ec,#e9f5db,#cfe1b9)]",
    outerBorderClass: "border-[#97a97c]/70",
    photoFrameClass:
      "border-white shadow-[0_12px_28px_rgba(113,131,85,0.18)]",
    titleClass: "text-[#344e41]",
    subtitleClass: "text-[#588157]",
    canvas: {
      background: "#e9f5db",
      border: "#97a97c",
      photoBorder: "#ffffff",
      text: "#344e41",
      mutedText: "#588157",
      accent: "#588157",
      decoration: "white",
    },
  },
  {
    kind: "strip",
    id: "lavender-mist",
    name: "Lavender Mist",
    subtitle: "Dreamy lilac & soft periwinkle.",
    brand: "AmoreFrame",
    accent: "💜",
    palette: ["#f3e8ff", "#d8b4fe", "#9333ea", "#ffffff"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#faf5ff_0%,#f3e8ff_50%,#e9d5ff_100%)]",
    outerBorderClass: "border-purple-300/80",
    photoFrameClass:
      "border-white shadow-[0_12px_28px_rgba(147,51,234,0.16)]",
    titleClass: "text-purple-950",
    subtitleClass: "text-purple-600",
    canvas: {
      background: "#f3e8ff",
      border: "#c084fc",
      photoBorder: "#ffffff",
      text: "#3b0764",
      mutedText: "#7e22ce",
      accent: "#a855f7",
      decoration: "kawaii",
    },
  },
  {
    kind: "strip",
    id: "newspaper-press",
    name: "Daily Love",
    subtitle: "Classic editorial newsprint press.",
    brand: "THE AMORE TIMES",
    accent: "❖",
    palette: ["#f4f1ea", "#262626", "#737373", "#ffffff"],
    backgroundClass:
      "bg-[linear-gradient(to_bottom,#f6f3ec,#ede8dd,#e5dfd3)]",
    outerBorderClass: "border-neutral-800/75",
    photoFrameClass:
      "border-neutral-900/85 shadow-[0_10px_24px_rgba(0,0,0,0.14)]",
    titleClass: "text-neutral-900",
    subtitleClass: "text-neutral-600",
    canvas: {
      background: "#f4f1ea",
      border: "#262626",
      photoBorder: "#171717",
      text: "#171717",
      mutedText: "#525252",
      accent: "#262626",
      decoration: "vintage",
    },
  },
]

const CARD_DESIGNS: CardDesign[] = [
  {
    kind: "card",
    id: "electric-match",
    name: "Electric Match",
    subtitle: "Sparks fly \u2014 holo edition.",
    brand: "AmoreFrame",
    palette: ["#fef08a", "#facc15", "#1d4ed8", "#111827"],
    backgroundClass:
      "bg-[linear-gradient(150deg,#fef9c3_0%,#fde68a_45%,#bfdbfe_100%)]",
    outerBorderClass: "border-yellow-400/70",
    photoFrameClass: "border-blue-700/40 shadow-[0_14px_32px_rgba(29,78,216,0.2)]",
    titleClass: "text-blue-950",
    subtitleClass: "text-amber-800",
    typeLabel: "Electric",
    hp: 180,
    moveName: "Perfect Spark",
    moveDamage: 120,
    moveDescription: "Two hearts charge together and never lose power.",
    rarity: "⚡",
    holoGradient: ["#facc15", "#fca5a5", "#93c5fd", "#c4b5fd", "#facc15"],
    canvas: {
      background: "#fde68a",
      border: "#eab308",
      photoBorder: "#1d4ed8",
      text: "#1f2937",
      mutedText: "#78350f",
      accent: "#1d4ed8",
    },
  },
  {
    kind: "card",
    id: "mythic-bloom",
    name: "Mythic Bloom",
    subtitle: "Rose-gold foil, straight from a fairytale.",
    brand: "AmoreFrame",
    palette: ["#fbcfe8", "#f9a8d4", "#fde68a", "#831843"],
    backgroundClass:
      "bg-[linear-gradient(150deg,#fff1f8_0%,#fbcfe8_45%,#fde68a_100%)]",
    outerBorderClass: "border-pink-300/70",
    photoFrameClass: "border-pink-600/30 shadow-[0_14px_32px_rgba(219,39,119,0.2)]",
    titleClass: "text-pink-950",
    subtitleClass: "text-pink-700",
    typeLabel: "Fairy",
    hp: 150,
    moveName: "Adventure Together",
    moveDamage: 100,
    moveDescription: "A bond so strong it blooms wherever they go.",
    rarity: "✦",
    holoGradient: ["#f9a8d4", "#fde68a", "#c4b5fd", "#f9a8d4"],
    canvas: {
      background: "#fbcfe8",
      border: "#db2777",
      photoBorder: "#fde68a",
      text: "#500724",
      mutedText: "#9d174d",
      accent: "#db2777",
    },
  },
  {
    kind: "card",
    id: "cosmic-vow",
    name: "Cosmic Vow",
    subtitle: "A promise written in the stars.",
    brand: "AmoreFrame",
    palette: ["#1e1b4b", "#4c1d95", "#7dd3fc", "#f5d0fe"],
    backgroundClass:
      "bg-[radial-gradient(circle_at_top,#312e81_0%,#1e1b4b_45%,#0b0620_100%)]",
    outerBorderClass: "border-indigo-400/50",
    photoFrameClass: "border-indigo-200/25 shadow-[0_16px_36px_rgba(0,0,0,0.4)]",
    titleClass: "text-indigo-100",
    subtitleClass: "text-purple-300",
    typeLabel: "Psychic",
    hp: 200,
    moveName: "Starbound Promise",
    moveDamage: 140,
    moveDescription: "Written across galaxies, made real right here.",
    rarity: "☾",
    holoGradient: ["#7dd3fc", "#c4b5fd", "#f5d0fe", "#7dd3fc"],
    canvas: {
      background: "#1e1b4b",
      border: "#818cf8",
      photoBorder: "#c4b5fd",
      text: "#ede9fe",
      mutedText: "#c4b5fd",
      accent: "#a5b4fc",
    },
  },
]

const ALL_DESIGNS: DesignOption[] = [...STRIP_DESIGNS, ...CARD_DESIGNS]

const FILTERS: FilterOption[] = BOOTH_FILTERS

export default function ResultClient() {
  const [photos, setPhotos] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<"strips" | "cards">("strips")
  const [selectedDesignId, setSelectedDesignId] = useState("noir-date")
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0)
  const [stickers] = useState<StickerMap>({})
  const [selectedFilterId, setSelectedFilterId] = useState("original")
  const [selectedBgId, setSelectedBgId] = useState("default")
  const [customBgImage, setCustomBgImage] = useState<string | null>(null)
  const [bgModalOpen, setBgModalOpen] = useState(false)
  const [caption, setCaption] = useState("")
  const [loading, setLoading] = useState(true)
  const [isDeveloping, setIsDeveloping] = useState(true)
  const [isDownloading, setIsDownloading] = useState(false)
  const [wizardStepIndex, setWizardStepIndex] = useState(0)

  const selectedBgPreset = useMemo(
    () => BACKGROUND_PRESETS.find((b) => b.id === selectedBgId) ?? BACKGROUND_PRESETS[0],
    [selectedBgId]
  )

  const selectedDesign =
    ALL_DESIGNS.find((design) => design.id === selectedDesignId) ??
    ALL_DESIGNS[0]

  const selectedFilter =
    FILTERS.find((filter) => filter.id === selectedFilterId) ?? FILTERS[0]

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
    try {
      const savedBg = localStorage.getItem(CUSTOM_BG_STORAGE_KEY)
      if (savedBg) setCustomBgImage(savedBg)
    } catch {
      // Ignore storage errors
    }
  }, [])

  useEffect(() => {
    if (loading || photos.length === 0) return
    const timer = window.setTimeout(() => {
      setIsDeveloping(false)
    }, 950)
    return () => window.clearTimeout(timer)
  }, [loading, photos.length])

  const previewPhotos = useMemo(() => photos.slice(0, MAX_PHOTOS), [photos])

  function retakePhotos() {
    sessionStorage.removeItem(STORAGE_KEY)
    window.location.href = "/booth/single"
  }

  async function handleDownload() {
    if (previewPhotos.length === 0 || isDownloading) return

    try {
      setIsDownloading(true)

      const trimmedCaption = caption.trim()
      const canvas = document.createElement("canvas")

      if (selectedDesign.kind === "strip") {
        const stripHeight = getStripHeight(previewPhotos.length, Boolean(trimmedCaption))
        canvas.width = STRIP_WIDTH
        canvas.height = stripHeight

        const ctx = canvas.getContext("2d")
        if (!ctx) return

        await drawStrip({
          ctx,
          photos: previewPhotos,
          design: selectedDesign,
          filter: selectedFilter,
          caption: trimmedCaption,
          stickers,
          stripHeight,
          bgPreset: selectedBgPreset,
          customBgImage: selectedBgId === "custom" ? customBgImage : null,
        })
      } else {
        canvas.width = CARD_WIDTH
        canvas.height = CARD_HEIGHT

        const ctx = canvas.getContext("2d")
        if (!ctx) return

        const photo = previewPhotos[selectedPhotoIndex] ?? previewPhotos[0]

        await drawCard({
          ctx,
          photo,
          design: selectedDesign,
          filter: selectedFilter,
          caption: trimmedCaption,
          stickers,
        })
      }

      const link = document.createElement("a")
      link.href = canvas.toDataURL("image/png")
      link.download = `amoreframe-${selectedDesign.id}-${selectedFilter.id}-${Date.now()}.png`
      link.click()
    } catch (error) {
      console.error("Download error:", error)
      alert("We could not download your memory. Please try again.")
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
            Preparing your strip preview...
          </p>
        </div>
      </main>
    )
  }

  return (
    <>
      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.96);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.35s ease-out;
        }
        .animate-scaleIn {
          animation: scaleIn 0.25s ease-out;
        }
      `}</style>

      <main className="amoura-page min-h-screen overflow-x-hidden">
        <section className="relative px-4 py-4 sm:px-6 lg:px-8">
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
                    Design → Style → Save
                  </p>
                </div>
              </div>
            </header>

            <div className="mt-3">
              <BoothStepper currentStepIndex={2} />
            </div>

            <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(280px,0.78fr)_minmax(0,1fr)]">
              <section className="relative flex flex-col justify-between rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/45 p-4 backdrop-blur-xl sm:p-5">
                <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amoura-red-soft/25 bg-amoura-red/10 px-3 py-1 font-semibold text-amoura-pink">
                    {selectedDesign.kind === "strip"
                      ? `Photo Strip · ${previewPhotos.length} ${previewPhotos.length === 1 ? "Shot" : "Shots"}`
                      : "Single Photo Card"}
                  </span>
                  <span className="text-amoura-muted">{selectedDesign.name}</span>
                </div>

                <div className="relative flex h-[50dvh] min-h-[340px] items-center justify-center sm:h-[56dvh] lg:h-[calc(100dvh-14.5rem)] lg:min-h-[440px] lg:max-h-[680px]">
                  <AnimatePresence mode="wait">
                    {isDeveloping || isDownloading ? (
                      <PhotoProcessingOverlay
                        key="processing"
                        label={
                          isDownloading
                            ? "Exporting high-res print..."
                            : "Developing your photostrip..."
                        }
                        sublabel={
                          isDownloading
                            ? "Rendering borders, filters, and stickers"
                            : "Preparing your AmoreFrame preview"
                        }
                      />
                    ) : (
                      <motion.div
                        key={`${selectedDesignId}-${selectedFilterId}-${selectedBgId}-${caption}-${selectedPhotoIndex}`}
                        initial={{ opacity: 0, y: 12, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.32, ease: "easeOut" }}
                        className="flex h-full w-full items-center justify-center"
                      >
                        {selectedDesign.kind === "strip" ? (
                          <StripPreview
                            photos={previewPhotos}
                            design={selectedDesign}
                            filter={selectedFilter}
                            caption={caption.trim()}
                            stickers={stickers}
                            bgPreset={selectedBgPreset}
                            customBgImage={selectedBgId === "custom" ? customBgImage : null}
                          />
                        ) : (
                          <CardPreview
                            photo={
                              previewPhotos[selectedPhotoIndex] ??
                              previewPhotos[0]
                            }
                            design={selectedDesign}
                            filter={selectedFilter}
                            caption={caption.trim()}
                            stickers={stickers}
                          />
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </section>

              {/* Inline 3-Step Studio (no modal) */}
              <aside className="flex min-w-0 flex-col rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/50 p-4 backdrop-blur-2xl sm:p-5 lg:h-[calc(100dvh-9.5rem)] lg:min-h-[520px] lg:max-h-[760px]">
                {/* Clickable 3-Step Pills — fits cleanly on mobile without clipping */}
                <div className="grid grid-cols-3 gap-1.5 pb-2">
                  {WIZARD_STEPS.map((wizardStep, index) => {
                    const active = index === wizardStepIndex
                    const done = index < wizardStepIndex
                    return (
                      <button
                        key={wizardStep.id}
                        type="button"
                        onClick={() => setWizardStepIndex(index)}
                        className={`min-h-[38px] rounded-full px-2.5 py-1.5 text-center text-xs font-semibold transition ${active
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
                  {selectedDesign.kind === "card" && previewPhotos.length > 1 && (
                    <div className="flex items-center gap-1">
                      {previewPhotos.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedPhotoIndex(idx)}
                          className={`h-7 w-7 rounded-full text-xs font-bold transition ${selectedPhotoIndex === idx
                              ? "bg-amoura-red text-white"
                              : "border border-white/15 bg-white/[0.05] text-amoura-muted hover:text-amoura-cream"
                            }`}
                          aria-label={`Use photo ${idx + 1} for card`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Active Step Controls */}
                <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
                  {WIZARD_STEPS[wizardStepIndex].id === "design" && (
                    <DesignStep
                      activeTab={activeTab}
                      setActiveTab={setActiveTab}
                      selectedDesignId={selectedDesignId}
                      onSelectDesign={(id) => {
                        setSelectedDesignId(id)
                        setWizardStepIndex(1)
                      }}
                      photos={previewPhotos}
                      filter={selectedFilter}
                    />
                  )}

                  {WIZARD_STEPS[wizardStepIndex].id === "style" && (
                    <div className="space-y-4">
                      {selectedDesign.kind === "strip" && (
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setBgModalOpen(true)}
                          className="group relative flex min-h-[54px] w-full items-center justify-between overflow-hidden rounded-2xl border border-amoura-red-soft/35 bg-gradient-to-r from-amoura-red/20 via-amoura-red-deep/20 to-black/50 px-4 py-3 text-left shadow-[0_0_24px_rgba(194,31,58,0.18)] transition hover:border-amoura-red-soft"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amoura-red/25 text-amoura-red-soft">
                              <Palette className="h-4 w-4 animate-pulse" />
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-amoura-cream sm:text-sm">
                                Customize Background
                              </p>
                              <p className="text-[11px] text-amoura-muted">
                                {selectedBgId === "custom"
                                  ? "Using your device photo"
                                  : selectedBgPreset.name}
                              </p>
                            </div>
                          </div>
                          <span className="rounded-full border border-amoura-red-soft/30 bg-black/40 px-3 py-1 text-[11px] font-semibold text-amoura-pink">
                            Change
                          </span>
                        </motion.button>
                      )}

                      <FilterStep
                        selectedFilterId={selectedFilterId}
                        setSelectedFilterId={setSelectedFilterId}
                      />
                    </div>
                  )}

                  {WIZARD_STEPS[wizardStepIndex].id === "finish" && (
                    <div className="space-y-4">
                      <CaptionStep
                        kind={selectedDesign.kind}
                        caption={caption}
                        setCaption={setCaption}
                      />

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
                          {isDownloading ? "Preparing image..." : "Download Image"}
                        </button>

                        <button
                          type="button"
                          onClick={retakePhotos}
                          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-amoura-red-soft/25 bg-black/35 px-6 py-2.5 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/50"
                        >
                          <RefreshCcw className="h-4 w-4" />
                          Retake Photos
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Thumb-Friendly Stepper Navigation */}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setWizardStepIndex((current) => Math.max(0, current - 1))
                    }
                    className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-amoura-red-soft/20 bg-black/35 px-5 py-2.5 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/45 ${wizardStepIndex === 0 ? "invisible" : ""
                      }`}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>

                  {wizardStepIndex < WIZARD_STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setWizardStepIndex((current) =>
                          Math.min(WIZARD_STEPS.length - 1, current + 1)
                        )
                      }
                      className="amoura-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
                    >
                      {wizardStepIndex === WIZARD_STEPS.length - 2
                        ? "Caption & Save"
                        : "Next"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDownload}
                      disabled={isDownloading}
                      className="amoura-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-70"
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </button>
                  )}
                </div>
              </aside>
            </section>
          </div>
        </section>
      </main>

      <BackgroundPickerModal
        open={bgModalOpen}
        onClose={() => setBgModalOpen(false)}
        selectedBgId={selectedBgId}
        customBgImage={customBgImage}
        onSelectPreset={(id) => setSelectedBgId(id)}
        onUploadCustomBg={(dataUrl) => {
          setCustomBgImage(dataUrl)
          setSelectedBgId("custom")
        }}
        onClearCustomBg={() => {
          setCustomBgImage(null)
          if (selectedBgId === "custom") setSelectedBgId("default")
        }}
      />
    </>
  )
}

function tabClass(active: boolean) {
  return `inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-semibold transition sm:text-sm ${active
      ? "bg-amoura-red-soft text-black"
      : "text-amoura-muted hover:text-amoura-cream"
    }`
}

function DesignStep({
  activeTab,
  setActiveTab,
  selectedDesignId,
  onSelectDesign,
  photos,
  filter,
}: {
  activeTab: "strips" | "cards"
  setActiveTab: (tab: "strips" | "cards") => void
  selectedDesignId: string
  onSelectDesign: (id: string) => void
  photos: string[]
  filter: FilterOption
}) {
  const list: DesignOption[] = activeTab === "strips" ? STRIP_DESIGNS : CARD_DESIGNS
  const previewPhoto = photos[0]

  return (
    <div>
      <div className="mb-4 inline-flex w-full items-center gap-1 rounded-full border border-amoura-red-soft/15 bg-black/25 p-1">
        <button onClick={() => setActiveTab("strips")} className={tabClass(activeTab === "strips")}>
          <Rows3 className="h-4 w-4" />
          Photo Strip ({photos.length})
        </button>
        <button onClick={() => setActiveTab("cards")} className={tabClass(activeTab === "cards")}>
          <Sparkles className="h-4 w-4" />
          Single Card
        </button>
      </div>

      <div key={activeTab} className="animate-fadeIn grid grid-cols-2 gap-3 pb-2 sm:grid-cols-3">
        {list.map((design) => {
          const active = selectedDesignId === design.id

          return (
            <button
              key={design.id}
              onClick={() => onSelectDesign(design.id)}
              className={`text-left transition ${active ? "scale-[1.02]" : "hover:-translate-y-0.5"
                }`}
            >
              {design.kind === "strip" ? (
                <StripPoster
                  design={design}
                  photos={photos}
                  filter={filter}
                  active={active}
                />
              ) : (
                <CardPoster
                  design={design}
                  photo={previewPhoto}
                  filter={filter}
                  active={active}
                />
              )}
              <p className="mt-2 truncate text-center text-xs font-semibold text-amoura-cream">
                {design.name}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function FilterStep({
  selectedFilterId,
  setSelectedFilterId,
}: {
  selectedFilterId: string
  setSelectedFilterId: (id: string) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-2.5 pb-2 sm:grid-cols-3">
      {FILTERS.map((filter) => {
        const active = selectedFilterId === filter.id

        return (
          <button
            key={filter.id}
            onClick={() => setSelectedFilterId(filter.id)}
            className={`rounded-2xl border px-3 py-3 text-left transition ${active
                ? "border-amoura-red-soft bg-amoura-red/10"
                : "border-amoura-red-soft/15 bg-black/25 hover:border-amoura-red-soft/35"
              }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-amoura-cream">
                  {filter.name}
                </p>
                <p className="truncate text-xs text-amoura-muted">
                  {filter.subtitle}
                </p>
              </div>
              {active ? (
                <Check className="h-4 w-4 shrink-0 text-amoura-red-soft" />
              ) : null}
            </div>
          </button>
        )
      })}
    </div>
  )
}

function CaptionStep({
  kind,
  caption,
  setCaption,
}: {
  kind: "strip" | "card"
  caption: string
  setCaption: (value: string) => void
}) {
  const placeholder =
    kind === "card" ? "e.g., Ken & Faye" : "For example: My favorite memory ♥"

  return (
    <div className="pb-2">
      <p className="text-sm leading-6 text-amoura-muted">
        {kind === "card"
          ? "Give your card a name — like a nickname for the two of you."
          : "Add a short line under your strip. Totally optional."}
      </p>

      <textarea
        value={caption}
        onChange={(event) => setCaption(event.target.value.slice(0, MAX_CAPTION))}
        maxLength={MAX_CAPTION}
        rows={3}
        placeholder={placeholder}
        className="mt-4 w-full resize-none rounded-2xl border border-amoura-red-soft/15 bg-black/35 px-4 py-3 text-sm text-amoura-cream outline-none transition placeholder:text-amoura-muted focus:border-amoura-red-soft/45"
      />

      <div className="mt-2 text-right text-xs text-amoura-muted">
        {caption.length}/{MAX_CAPTION}
      </div>
    </div>
  )
}

function StickerOverlay({
  stickers,
  onRemove,
}: {
  stickers: StickerMap
  onRemove?: (slot: StickerSlot) => void
}) {
  const positions: { slot: StickerSlot; className: string }[] = [
    { slot: "topLeft", className: "left-1.5 top-1.5 sm:left-2 sm:top-2" },
    { slot: "topRight", className: "right-1.5 top-1.5 sm:right-2 sm:top-2" },
    { slot: "bottomLeft", className: "left-1.5 bottom-1.5 sm:left-2 sm:bottom-2" },
    { slot: "bottomRight", className: "right-1.5 bottom-1.5 sm:right-2 sm:bottom-2" },
  ]

  return (
    <>
      {positions.map(({ slot, className }) => {
        const emoji = stickers[slot]
        if (!emoji) return null

        return (
          <button
            key={slot}
            type="button"
            onClick={() => onRemove?.(slot)}
            className={`absolute z-20 flex h-7 w-7 items-center justify-center rounded-full bg-black/30 text-base leading-none backdrop-blur-sm transition hover:scale-110 sm:h-9 sm:w-9 sm:text-xl ${className}`}
            aria-label={`Remove ${emoji} sticker`}
          >
            {emoji}
          </button>
        )
      })}
    </>
  )
}

function StripPreview({
  photos,
  design,
  filter,
  caption,
  stickers,
  onRemoveSticker,
  bgPreset,
  customBgImage,
}: {
  photos: string[]
  design: StripDesign
  filter: FilterOption
  caption: string
  stickers: StickerMap
  onRemoveSticker?: (slot: StickerSlot) => void
  bgPreset?: BackgroundPreset
  customBgImage?: string | null
}) {
  const displayPhotos = photos.slice(0, MAX_PHOTOS)
  const stripHeight = getStripHeight(displayPhotos.length, Boolean(caption))
  const hasCustomBg = Boolean(customBgImage)
  const hasPresetOverride = Boolean(bgPreset && bgPreset.id !== "default")
  const textClass = hasCustomBg
    ? "text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]"
    : hasPresetOverride
      ? bgPreset?.isLight
        ? "text-stone-900"
        : "text-amoura-cream"
      : design.titleClass
  const subTextClass = hasCustomBg
    ? "text-rose-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]"
    : hasPresetOverride
      ? bgPreset?.isLight
        ? "text-stone-600"
        : "text-amoura-pink"
      : design.subtitleClass

  return (
    <div className="flex h-full w-full items-center justify-center p-1">
      <div
        className={`relative flex h-full max-h-full w-auto max-w-full flex-col overflow-hidden rounded-[1.35rem] border p-2.5 shadow-2xl sm:p-3.5 ${hasCustomBg || hasPresetOverride ? "" : design.backgroundClass
          } ${design.outerBorderClass}`}
        style={{
          aspectRatio: `${STRIP_WIDTH} / ${stripHeight}`,
          ...(hasCustomBg
            ? {
              backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.32), rgba(0,0,0,0.45)), url(${customBgImage})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
            : hasPresetOverride && bgPreset
              ? { background: bgPreset.previewStyle }
              : {}),
        }}
      >
        <StripDecorations design={design} />
        <StickerOverlay stickers={stickers} onRemove={onRemoveSticker} />

        <div className="relative z-10 shrink-0 text-center">
          <p
            className={`text-[clamp(0.75rem,0.7vw+0.42rem,1.25rem)] font-bold leading-tight ${textClass}`}
          >
            {design.brand}
          </p>
          <p
            className={`mt-0.5 text-[0.4rem] uppercase tracking-[0.2em] sm:text-[0.48rem] ${subTextClass}`}
          >
            {design.name}
          </p>
        </div>

        <div
          className={`relative z-10 mt-1.5 grid min-h-0 flex-1 gap-1.5 sm:mt-2 sm:gap-2 ${
            design.canvas.decoration === "film35" ? "px-5 sm:px-6" : ""
          }`}
          style={{
            gridTemplateRows: `repeat(${Math.max(1, displayPhotos.length)}, minmax(0, 1fr))`,
          }}
        >
          {displayPhotos.map((photo, index) => (
            <div
              key={`${photo}-${index}`}
              className="min-h-0 overflow-hidden rounded-[2px] bg-black/15"
            >
              <img
                src={photo}
                alt={`Captured shot ${index + 1}`}
                className="h-full w-full object-cover"
                style={{ filter: filter.cssFilter, transition: "filter 300ms ease" }}
              />
            </div>
          ))}
        </div>

        {caption ? (
          <div className="relative z-10 mt-1.5 shrink-0 rounded-xl border border-white/15 bg-black/25 px-2.5 py-1 text-center backdrop-blur-sm sm:mt-2 sm:py-1.5">
            <p
              className={`truncate text-[0.52rem] font-medium leading-3 sm:text-[0.66rem] sm:leading-4 ${textClass}`}
            >
              {caption}
            </p>
          </div>
        ) : null}

        <div className={`relative z-10 mt-1 shrink-0 text-center sm:mt-1.5 ${textClass}`}>
          <p className="text-sm leading-none sm:text-base">{design.accent}</p>
          <p
            className={`mt-0.5 text-[0.36rem] uppercase tracking-[0.16em] sm:text-[0.44rem] ${subTextClass}`}
          >
            Captured with love
          </p>
        </div>
      </div>
    </div>
  )
}

function CardPreview({
  photo,
  design,
  filter,
  caption,
  stickers,
  onRemoveSticker,
}: {
  photo?: string
  design: CardDesign
  filter: FilterOption
  caption: string
  stickers: StickerMap
  onRemoveSticker?: (slot: StickerSlot) => void
}) {
  return (
    <div className="flex h-full w-full items-center justify-center p-1">
      <div
        className={`relative flex h-full max-h-full w-auto max-w-full flex-col overflow-hidden rounded-[1.5rem] border-[3px] p-3 shadow-2xl sm:rounded-[1.75rem] sm:p-4 ${design.backgroundClass} ${design.outerBorderClass}`}
        style={{ aspectRatio: `${CARD_WIDTH} / ${CARD_HEIGHT}` }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-[0.16] mix-blend-overlay"
          style={{
            backgroundImage: `linear-gradient(135deg, ${design.holoGradient.join(", ")})`,
          }}
        />

        <StickerOverlay stickers={stickers} onRemove={onRemoveSticker} />

        <div className="relative z-10 flex items-center justify-between">
          <span
            className={`rounded-full border px-2.5 py-1 text-[0.55rem] font-bold uppercase tracking-wide sm:text-[0.62rem] ${design.subtitleClass}`}
          >
            {design.typeLabel}
          </span>
          <span className={`text-sm font-bold sm:text-base ${design.titleClass}`}>
            {design.hp} HP
          </span>
        </div>

        <p
          className={`relative z-10 mt-2 text-center text-[clamp(1rem,1.6vw+0.6rem,1.6rem)] font-bold ${design.titleClass}`}
          style={{ fontFamily: "Georgia, serif" }}
        >
          {caption || "Two Hearts"}
        </p>

        <div
          className={`relative z-10 mt-2 min-h-0 flex-1 overflow-hidden rounded-[1rem] border-[3px] bg-black/10 sm:border-[4px] ${design.photoFrameClass}`}
        >
          {photo ? (
            <img
              src={photo}
              alt="Selected shot"
              className="h-full w-full object-cover"
              style={{ filter: filter.cssFilter, transition: "filter 300ms ease" }}
            />
          ) : null}
        </div>

        <div className="relative z-10 mt-2 shrink-0 rounded-xl border border-white/10 bg-black/15 px-3 py-2">
          <div className="flex items-center justify-between">
            <p className={`text-[0.6rem] font-bold sm:text-xs ${design.titleClass}`}>
              {design.moveName}
            </p>
            <p className={`text-[0.6rem] font-bold sm:text-xs ${design.titleClass}`}>
              {design.moveDamage}
            </p>
          </div>
          <p
            className={`mt-1 truncate text-[0.5rem] italic leading-3 sm:text-[0.58rem] ${design.subtitleClass}`}
          >
            {design.moveDescription}
          </p>
        </div>

        <div className={`relative z-10 mt-2 shrink-0 text-center ${design.titleClass}`}>
          <p className="text-sm leading-none sm:text-base">
            {design.rarity} {design.rarity} {design.rarity}
          </p>
        </div>
      </div>
    </div>
  )
}

function StripPoster({
  design,
  photos,
  filter,
  active,
}: {
  design: StripDesign
  photos: string[]
  filter: FilterOption
  active: boolean
}) {
  const slotCount = Math.max(1, Math.min(MAX_PHOTOS, photos.length || 3))
  const slots = Array.from({ length: slotCount }, (_, i) => photos[i])
  const aspectClass =
    slotCount === 1
      ? "aspect-[9/11]"
      : slotCount === 2
        ? "aspect-[9/17]"
        : slotCount === 4
          ? "aspect-[9/28]"
          : "aspect-[9/24]"

  return (
    <div
      className={`relative mx-auto ${aspectClass} w-full max-w-[170px] overflow-hidden rounded-[1.2rem] border p-2.5 transition ${design.backgroundClass} ${active
          ? "border-amoura-red-soft shadow-[0_0_35px_rgba(194,31,58,0.2)]"
          : design.outerBorderClass
        }`}
    >
      <StripDecorations design={design} small />

      {active ? (
        <div className="absolute right-2 top-2 z-20 rounded-full border border-amoura-red-soft/40 bg-black/40 p-1 text-amoura-red-soft backdrop-blur">
          <Check className="h-3.5 w-3.5" />
        </div>
      ) : null}

      <div className="relative z-10 text-center">
        <p className={`text-[10px] font-bold ${design.titleClass}`}>{design.brand}</p>
      </div>

      <div
        className={`relative z-10 mt-2 grid gap-1.5 ${
          design.canvas.decoration === "film35" ? "px-3" : ""
        }`}
      >
        {slots.map((photo, index) => (
          <div key={index} className="overflow-hidden rounded-[2px]">
            {photo ? (
              <img
                src={photo}
                alt=""
                className="aspect-[4/3] w-full object-cover"
                style={{ filter: filter.cssFilter }}
              />
            ) : (
              <div className="aspect-[4/3] w-full bg-black/10" />
            )}
          </div>
        ))}
      </div>

      <div className="relative z-10 mt-2 text-center">
        <p className={`text-[10px] ${design.titleClass}`}>{design.accent}</p>
      </div>
    </div>
  )
}

function CardPoster({
        design,
        photo,
        filter,
        active,
}: {
        design: CardDesign
      photo?: string
      filter: FilterOption
      active: boolean
}) {
  return (
      <div
        className={`relative mx-auto w-full max-w-[170px] overflow-hidden rounded-[1.2rem] border-[2.5px] p-2.5 transition ${design.backgroundClass} ${active
            ? "border-amoura-red-soft shadow-[0_0_35px_rgba(194,31,58,0.2)]"
            : design.outerBorderClass
          }`}
        style={{ aspectRatio: `${CARD_WIDTH} / ${CARD_HEIGHT}` }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-[0.16] mix-blend-overlay"
          style={{ backgroundImage: `linear-gradient(135deg, ${design.holoGradient.join(", ")})` }}
        />

        {active ? (
          <div className="absolute right-2 top-2 z-20 rounded-full border border-amoura-red-soft/40 bg-black/40 p-1 text-amoura-red-soft backdrop-blur">
            <Check className="h-3.5 w-3.5" />
          </div>
        ) : null}

        <div className="relative z-10 flex items-center justify-between">
          <span className={`text-[8px] font-bold uppercase ${design.subtitleClass}`}>
            {design.typeLabel}
          </span>
          <span className={`text-[9px] font-bold ${design.titleClass}`}>{design.hp} HP</span>
        </div>

        <div className={`relative z-10 mt-1.5 overflow-hidden rounded-md border-[2px] ${design.photoFrameClass}`}>
          {photo ? (
            <img
              src={photo}
              alt=""
              className="aspect-[4/5] w-full object-cover"
              style={{ filter: filter.cssFilter }}
            />
          ) : (
            <div className="aspect-[4/5] w-full bg-black/10" />
          )}
        </div>

        <div className="relative z-10 mt-1.5 text-center">
          <p className={`text-[9px] ${design.titleClass}`}>{design.rarity}</p>
        </div>
      </div>
      )
}

      function StripDecorations({
        design,
        small = false,
}: {
        design: StripDesign
      small?: boolean
}) {
  const size = small ? "text-xs" : "text-sm"

      if (design.canvas.decoration === "vintage") {
    return (
      <div className="pointer-events-none absolute inset-0 opacity-35">
        <div className="absolute left-2 top-0 h-full w-3 bg-[repeating-linear-gradient(to_bottom,#451a03_0px,#451a03_8px,transparent_8px,transparent_17px)]" />
        <div className="absolute right-2 top-0 h-full w-3 bg-[repeating-linear-gradient(to_bottom,#451a03_0px,#451a03_8px,transparent_8px,transparent_17px)]" />
      </div>
      )
  }

      if (design.canvas.decoration === "barkada") {
    return (
      <div className={`pointer-events-none absolute inset-0 opacity-90 ${size}`}>
        <span className="absolute left-3 top-4">🌼</span>
        <span className="absolute right-3 top-8">😊</span>
        <span className="absolute left-2 top-[42%]">🌸</span>
        <span className="absolute right-2 top-[56%]">🌈</span>
        <span className="absolute bottom-4 left-3">✿</span>
        <span className="absolute bottom-4 right-3">🌼</span>
      </div>
      )
  }

      if (
      design.canvas.decoration === "romance" ||
      design.canvas.decoration === "kawaii"
      ) {
    return (
      <div className={`pointer-events-none absolute inset-0 opacity-80 ${size}`}>
        <span className="absolute left-3 top-3">♥</span>
        <span className="absolute right-3 top-3">♥</span>
        <span className="absolute left-3 bottom-3">♡</span>
        <span className="absolute right-3 bottom-3">♡</span>
      </div>
      )
  }

      if (
      design.canvas.decoration === "midnight" ||
      design.canvas.decoration === "noir"
      ) {
    return (
      <div className={`pointer-events-none absolute inset-0 opacity-80 ${size}`}>
        <span className="absolute left-3 top-3">✦</span>
        <span className="absolute right-3 top-5">☾</span>
        <span className="absolute left-3 bottom-4">✧</span>
        <span className="absolute right-3 bottom-3">✦</span>
      </div>
      )
  }

      if (design.canvas.decoration === "retro") {
    return (
      <div className={`pointer-events-none absolute inset-0 opacity-80 ${size}`}>
        <span className="absolute left-3 top-3">★</span>
        <span className="absolute right-3 top-3">●</span>
        <span className="absolute left-3 bottom-3">◆</span>
        <span className="absolute right-3 bottom-3">★</span>
      </div>
      )
  }

      if (design.canvas.decoration === "christmas") {
    return (
      <div className={`pointer-events-none absolute inset-0 opacity-90 ${size}`}>
        <span className="absolute left-3 top-3">🎄</span>
        <span className="absolute right-3 top-3">❄️</span>
        <span className="absolute left-3 bottom-3">🎁</span>
        <span className="absolute right-3 bottom-3">★</span>
      </div>
      )
  }

      if (design.canvas.decoration === "winter") {
    return (
      <div className={`pointer-events-none absolute inset-0 opacity-85 ${size}`}>
        <span className="absolute left-3 top-3">❄️</span>
        <span className="absolute right-3 top-3">✧</span>
        <span className="absolute left-3 bottom-3">❅</span>
        <span className="absolute right-3 bottom-3">❄️</span>
      </div>
      )
  }

      if (design.canvas.decoration === "theater") {
    return (
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-2 rounded-xl border-2 border-[#7c1118]/75" />
        <div className="absolute left-0 top-1/2 h-4 w-2 -translate-y-1/2 rounded-r-full bg-black/80" />
        <div className="absolute right-0 top-1/2 h-4 w-2 -translate-y-1/2 rounded-l-full bg-black/80" />
      </div>
      )
  }

      if (design.canvas.decoration === "lace") {
    return (
      <div className="pointer-events-none absolute inset-2.5 rounded-xl border-2 border-dotted border-white/70" />
      )
  }

      if (design.canvas.decoration === "polka") {
    return (
      <div className="pointer-events-none absolute inset-3 rounded-xl border border-stone-900/20" />
      )
  }

      if (design.canvas.decoration === "receipt") {
    return (
      <div className="pointer-events-none absolute inset-x-3 top-11 bottom-10 flex flex-col justify-between">
        <div className="border-t border-dashed border-neutral-500/70" />
        <div className="border-b border-dashed border-neutral-500/70" />
      </div>
      )
  }

      if (
      design.canvas.decoration === "spotify-dark" ||
      design.canvas.decoration === "spotify-light"
      ) {
    const barColor =
      design.canvas.decoration === "spotify-dark"
      ? "bg-white/75"
      : "bg-zinc-800/80"
      return (
      <div className="pointer-events-none absolute inset-x-4 bottom-8 flex items-center justify-center gap-1 opacity-80">
        <span className={`h-1.5 w-0.5 rounded-full ${barColor}`} />
        <span className={`h-3 w-0.5 rounded-full ${barColor}`} />
        <span className={`h-2 w-0.5 rounded-full ${barColor}`} />
        <span className={`h-3.5 w-0.5 rounded-full ${barColor}`} />
        <span className={`h-2 w-0.5 rounded-full ${barColor}`} />
        <span className={`h-1.5 w-0.5 rounded-full ${barColor}`} />
      </div>
      )
  }

      if (design.canvas.decoration === "pearl") {
    return (
      <div className="pointer-events-none absolute inset-2.5 rounded-xl border-[3px] border-dotted border-[#fff5f7]/80" />
      )
  }

      if (design.canvas.decoration === "film35") {
    return (
      <div className="pointer-events-none absolute inset-0">
        <div
          className={`absolute left-1.5 top-2 bottom-2 ${small ? "w-2" : "w-3.5 sm:w-4"
            } bg-[repeating-linear-gradient(to_bottom,#f4f4f5_0px,#f4f4f5_10px,transparent_10px,transparent_18px)] opacity-90`}
        />
        <div
          className={`absolute right-1.5 top-2 bottom-2 ${small ? "w-2" : "w-3.5 sm:w-4"
            } bg-[repeating-linear-gradient(to_bottom,#f4f4f5_0px,#f4f4f5_10px,transparent_10px,transparent_18px)] opacity-90`}
        />
      </div>
      )
  }

      return (
      <div className="pointer-events-none absolute inset-4 rounded-[1.2rem] border border-black/10" />
      )
}

      async function drawStrip({
        ctx,
        photos,
        design,
        filter,
        caption,
        stickers,
        stripHeight,
        bgPreset,
        customBgImage,
}: {
        ctx: CanvasRenderingContext2D
      photos: string[]
      design: StripDesign
      filter: FilterOption
      caption: string
      stickers: StickerMap
      stripHeight: number
      bgPreset?: BackgroundPreset
      customBgImage?: string | null
}) {
  const hasCustomBg = Boolean(customBgImage)
      const hasPresetOverride = Boolean(bgPreset && bgPreset.id !== "default")

      if (hasCustomBg && customBgImage) {
    const bgImg = await loadImage(customBgImage)
      ctx.save()
      roundedPath(ctx, 0, 0, STRIP_WIDTH, stripHeight, 64)
      ctx.clip()
      drawImageCover(ctx, bgImg, 0, 0, STRIP_WIDTH, stripHeight, "none")
      ctx.fillStyle = "rgba(0,0,0,0.38)"
      ctx.fillRect(0, 0, STRIP_WIDTH, stripHeight)
      ctx.restore()
  } else if (hasPresetOverride && bgPreset) {
    const grad = ctx.createLinearGradient(0, 0, 0, stripHeight)
      grad.addColorStop(0, bgPreset.canvasColor)
      grad.addColorStop(1, bgPreset.canvasGradientEnd ?? bgPreset.canvasColor)
      ctx.save()
      roundedPath(ctx, 0, 0, STRIP_WIDTH, stripHeight, 64)
      ctx.fillStyle = grad
      ctx.fill()
      ctx.restore()
  } else {
        drawRoundedRect(
          ctx,
          0,
          0,
          STRIP_WIDTH,
          stripHeight,
          64,
          design.canvas.background
        )
      }

      const textColor = hasCustomBg
      ? "#ffffff"
      : hasPresetOverride
      ? bgPreset?.isLight
      ? "#1c1917"
      : "#f8eeee"
      : design.canvas.text
      const mutedTextColor = hasCustomBg
      ? "#ffe4e6"
      : hasPresetOverride
      ? bgPreset?.isLight
      ? "#57534e"
      : "#f3a2b1"
      : design.canvas.mutedText

      drawBorder(
      ctx,
      24,
      24,
      STRIP_WIDTH - 48,
      stripHeight - 48,
      46,
      design.canvas.border,
      8
      )

      drawCanvasDecorations(ctx, design, stripHeight)

      ctx.textAlign = "center"
      ctx.fillStyle = textColor
      ctx.font = "bold 54px Georgia, serif"
      ctx.fillText(design.brand, STRIP_WIDTH / 2, 76)

      ctx.fillStyle = mutedTextColor
      ctx.font = "bold 18px Arial, sans-serif"
      ctx.fillText(design.name.toUpperCase(), STRIP_WIDTH / 2, 110)

      let y = TOP_PADDING

      const isFilm35 = design.canvas.decoration === "film35"
      const drawPhotoW = isFilm35 ? 690 : PHOTO_WIDTH

  for (let index = 0; index < photos.length; index += 1) {
    const image = await loadImage(photos[index])
    const x = (STRIP_WIDTH - drawPhotoW) / 2

    drawImageCover(
      ctx,
      image,
      x,
      y,
      drawPhotoW,
      PHOTO_HEIGHT,
      filter.canvasFilter
    )

    y += PHOTO_HEIGHT + GAP
  }

      if (caption) {
    const captionBoxX = 120
      const captionBoxY = stripHeight - 138
      const captionBoxWidth = STRIP_WIDTH - 240
      const captionBoxHeight = 58

      ctx.save()
      ctx.globalAlpha = 0.18
      drawRoundedRect(
      ctx,
      captionBoxX,
      captionBoxY,
      captionBoxWidth,
      captionBoxHeight,
      28,
      "#000000"
      )
      ctx.restore()

      ctx.save()
      ctx.strokeStyle = design.canvas.border
      ctx.lineWidth = 2
      roundedPath(
      ctx,
      captionBoxX,
      captionBoxY,
      captionBoxWidth,
      captionBoxHeight,
      28
      )
      ctx.stroke()
      ctx.restore()

      ctx.fillStyle = design.canvas.text
      ctx.font = "500 24px Arial, sans-serif"
      ctx.fillText(caption, STRIP_WIDTH / 2, stripHeight - 100)
  }

      ctx.fillStyle = design.canvas.accent
      ctx.font = "bold 42px Georgia, serif"
      ctx.fillText(design.accent, STRIP_WIDTH / 2, stripHeight - 42)

      drawStickers(ctx, stickers, STRIP_WIDTH, stripHeight, 46, 64)
}

      async function drawCard({
        ctx,
        photo,
        design,
        filter,
        caption,
        stickers,
}: {
        ctx: CanvasRenderingContext2D
      photo: string
      design: CardDesign
      filter: FilterOption
      caption: string
      stickers: StickerMap
}) {
        drawRoundedRect(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, 48, design.canvas.background)

  const gradient = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT)
  design.holoGradient.forEach((color, index) => {
        gradient.addColorStop(index / Math.max(design.holoGradient.length - 1, 1), color)
      })

      ctx.save()
      ctx.globalAlpha = 0.16
      roundedPath(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, 48)
      ctx.fillStyle = gradient
      ctx.fill()
      ctx.restore()

      drawBorder(ctx, 20, 20, CARD_WIDTH - 40, CARD_HEIGHT - 40, 38, design.canvas.border, 10)
      drawBorder(ctx, 32, 32, CARD_WIDTH - 64, CARD_HEIGHT - 64, 30, design.canvas.accent, 2)

      ctx.textAlign = "left"
      ctx.fillStyle = design.canvas.text
      ctx.font = "bold 26px Arial, sans-serif"
      ctx.fillText(design.typeLabel.toUpperCase(), 64, 90)

      ctx.textAlign = "right"
      ctx.fillStyle = design.canvas.accent
      ctx.font = "bold 40px Georgia, serif"
      ctx.fillText(`${design.hp} HP`, CARD_WIDTH - 64, 92)

      ctx.textAlign = "center"
      ctx.fillStyle = design.canvas.text
      ctx.font = "bold 52px Georgia, serif"
      ctx.fillText(caption || "Two Hearts", CARD_WIDTH / 2, 150)

      const photoX = 64
      const photoY = 190
      const photoW = CARD_WIDTH - 128
      const photoH = 600

      drawPhotoFrame(ctx, photoX, photoY, photoW, photoH, design.canvas.photoBorder)
      const image = await loadImage(photo)
      drawImageCover(
      ctx,
      image,
      photoX + 14,
      photoY + 14,
      photoW - 28,
      photoH - 28,
      filter.canvasFilter
      )

      const moveY = photoY + photoH + 30
      const moveH = 200

      ctx.save()
      ctx.globalAlpha = 0.14
      drawRoundedRect(ctx, 64, moveY, CARD_WIDTH - 128, moveH, 24, "#000000")
      ctx.restore()

      ctx.textAlign = "left"
      ctx.fillStyle = design.canvas.text
      ctx.font = "bold 30px Arial, sans-serif"
      ctx.fillText(design.moveName, 90, moveY + 46)

      ctx.textAlign = "right"
      ctx.fillStyle = design.canvas.accent
      ctx.font = "bold 34px Georgia, serif"
      ctx.fillText(`${design.moveDamage}`, CARD_WIDTH - 90, moveY + 46)

      ctx.textAlign = "left"
      ctx.fillStyle = design.canvas.mutedText
      ctx.font = "italic 22px Arial, sans-serif"
      wrapCanvasText(ctx, design.moveDescription, 90, moveY + 84, CARD_WIDTH - 180, 30, 3)

      ctx.textAlign = "center"
      ctx.fillStyle = design.canvas.accent
      ctx.font = "34px Georgia, serif"
      ctx.fillText(`${design.rarity}  ${design.rarity}  ${design.rarity}`, CARD_WIDTH / 2, CARD_HEIGHT - 60)

      ctx.fillStyle = design.canvas.mutedText
      ctx.font = "16px Arial, sans-serif"
      ctx.fillText("AmoreFrame · Captured with love", CARD_WIDTH / 2, CARD_HEIGHT - 30)

      drawStickers(ctx, stickers, CARD_WIDTH, CARD_HEIGHT, 46, 60)
}

      function drawStickers(
      ctx: CanvasRenderingContext2D,
      stickers: StickerMap,
      width: number,
      height: number,
      inset: number,
      fontSize: number
      ) {
        ctx.save()
  ctx.font = `${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`
      ctx.textBaseline = "middle"

      if (stickers.topLeft) {
        ctx.textAlign = "left"
    ctx.fillText(stickers.topLeft, inset, inset + fontSize / 2)
  }

      if (stickers.topRight) {
        ctx.textAlign = "right"
    ctx.fillText(stickers.topRight, width - inset, inset + fontSize / 2)
  }

      if (stickers.bottomLeft) {
        ctx.textAlign = "left"
    ctx.fillText(stickers.bottomLeft, inset, height - inset - fontSize / 2)
  }

      if (stickers.bottomRight) {
        ctx.textAlign = "right"
    ctx.fillText(stickers.bottomRight, width - inset, height - inset - fontSize / 2)
  }

      ctx.restore()
}

      function drawCanvasDecorations(
      ctx: CanvasRenderingContext2D,
      design: StripDesign,
      stripHeight: number
      ) {
  const decoration = design.canvas.decoration

      ctx.save()
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillStyle = design.canvas.accent
      ctx.strokeStyle = design.canvas.accent
      ctx.globalAlpha = 0.75

      if (decoration === "vintage") {
        ctx.globalAlpha = 0.3

    for (let y = 44; y < stripHeight - 44; y += 44) {
        drawRoundedRect(ctx, 34, y, 24, 20, 5, design.canvas.text)
      drawRoundedRect(ctx, STRIP_WIDTH - 58, y, 24, 20, 5, design.canvas.text)
    }
  }

      if (decoration === "romance" || decoration === "kawaii") {
        ctx.font = `34px Georgia, serif`
    ctx.fillText("♥", 80, 82)
      ctx.fillText("♥", STRIP_WIDTH - 80, 82)
      ctx.fillText("♡", 80, stripHeight - 72)
      ctx.fillText("♡", STRIP_WIDTH - 80, stripHeight - 72)
  }

      if (decoration === "noir" || decoration === "midnight") {
        ctx.font = `34px Georgia, serif`
    ctx.fillText("✦", 80, 82)
      ctx.fillText("☾", STRIP_WIDTH - 80, 88)
      ctx.fillText("✧", 80, stripHeight - 72)
      ctx.fillText("✦", STRIP_WIDTH - 80, stripHeight - 72)
  }

      if (decoration === "barkada") {
        ctx.font = `32px Arial`
    ctx.fillText("🌼", 80, 82)
      ctx.fillText("😊", STRIP_WIDTH - 80, 90)
      ctx.fillText("🌸", 76, stripHeight * 0.46)
      ctx.fillText("🌈", STRIP_WIDTH - 76, stripHeight * 0.56)
      ctx.fillText("✿", 82, stripHeight - 72)
      ctx.fillText("🌼", STRIP_WIDTH - 82, stripHeight - 72)
  }

      if (decoration === "retro") {
        ctx.font = `34px Georgia, serif`
    ctx.fillText("★", 80, 82)
      ctx.fillText("●", STRIP_WIDTH - 80, 82)
      ctx.fillText("◆", 80, stripHeight - 72)
      ctx.fillText("★", STRIP_WIDTH - 80, stripHeight - 72)
  }

      if (decoration === "christmas") {
        ctx.font = `32px Arial`
    ctx.fillText("🎄", 80, 82)
      ctx.fillText("❄️", STRIP_WIDTH - 80, 82)
      ctx.fillText("🎁", 80, stripHeight - 72)
      ctx.fillText("★", STRIP_WIDTH - 80, stripHeight - 72)
  }

      if (decoration === "winter") {
        ctx.font = `32px Arial`
    ctx.fillText("❄️", 80, 82)
      ctx.fillText("✧", STRIP_WIDTH - 80, 82)
      ctx.fillText("❅", 80, stripHeight - 72)
      ctx.fillText("❄️", STRIP_WIDTH - 80, stripHeight - 72)
  }

      if (decoration === "theater") {
        ctx.globalAlpha = 0.85
    ctx.strokeStyle = design.canvas.border
      ctx.lineWidth = 4
      drawRoundedBorder(ctx, 42, 42, STRIP_WIDTH - 84, stripHeight - 84, 24)
      ctx.font = "bold 20px Georgia, serif"
      ctx.fillText("★", 72, 76)
      ctx.fillText("★", STRIP_WIDTH - 72, 76)
  }

      if (decoration === "lace" || decoration === "pearl") {
        ctx.globalAlpha = 0.8
    ctx.strokeStyle = design.canvas.photoBorder
      ctx.lineWidth = 5
      ctx.setLineDash([8, 12])
      drawRoundedBorder(ctx, 40, 40, STRIP_WIDTH - 80, stripHeight - 80, 34)
      ctx.setLineDash([])
  }

      if (decoration === "polka") {
        ctx.globalAlpha = 0.25
    ctx.fillStyle = design.canvas.text
      for (let y = 40; y < stripHeight - 30; y += 54) {
      for (let x = 40; x < STRIP_WIDTH - 30; x += 54) {
        ctx.beginPath()
        ctx.arc(x, y, 5, 0, Math.PI * 2)
      ctx.fill()
      }
    }
  }

      if (decoration === "receipt") {
        ctx.globalAlpha = 0.55
    ctx.strokeStyle = design.canvas.text
      ctx.lineWidth = 2
      ctx.setLineDash([10, 8])
      ctx.beginPath()
      ctx.moveTo(70, 124)
      ctx.lineTo(STRIP_WIDTH - 70, 124)
      ctx.moveTo(70, stripHeight - 150)
      ctx.lineTo(STRIP_WIDTH - 70, stripHeight - 150)
      ctx.stroke()
      ctx.setLineDash([])

      // Thermal barcode bars at bottom
      ctx.globalAlpha = 0.85
      ctx.fillStyle = design.canvas.text
      const barY = stripHeight - 122
      for (let bx = 260; bx < STRIP_WIDTH - 260; bx += 14) {
      const bw = bx % 28 === 0 ? 6 : 3
      ctx.fillRect(bx, barY, bw, 42)
    }
  }

      if (decoration === "spotify-dark" || decoration === "spotify-light") {
        ctx.globalAlpha = 0.85
    ctx.fillStyle = design.canvas.text
      const centerY = stripHeight - 92
      const heights = [12, 26, 18, 34, 22, 14, 28, 16]
    heights.forEach((h, i) => {
      const x = STRIP_WIDTH / 2 - 44 + i * 12
      drawRoundedRect(ctx, x, centerY - h / 2, 5, h, 3, design.canvas.text)
    })
  }

      if (decoration === "film35") {
        ctx.globalAlpha = 0.92
    for (let y = 36; y < stripHeight - 36; y += 52) {
        drawRoundedRect(ctx, 28, y, 42, 30, 6, "#f4f4f5")
      drawRoundedRect(ctx, STRIP_WIDTH - 70, y, 42, 30, 6, "#f4f4f5")
    }
  }

      if (decoration === "white") {
        ctx.globalAlpha = 0.16
    ctx.strokeStyle = design.canvas.text
      ctx.lineWidth = 2
      drawRoundedBorder(ctx, 44, 44, STRIP_WIDTH - 88, stripHeight - 88, 36)
  }

      ctx.restore()
}

      function drawPhotoFrame(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      width: number,
      height: number,
      photoBorderColor: string
      ) {
        ctx.save()
  ctx.shadowColor = "rgba(0,0,0,0.25)"
      ctx.shadowBlur = 24
      ctx.shadowOffsetY = 10
      drawRoundedRect(ctx, x, y, width, height, 28, photoBorderColor)
      ctx.restore()
}

      function drawImageCover(
      ctx: CanvasRenderingContext2D,
      image: HTMLImageElement,
      x: number,
      y: number,
      width: number,
      height: number,
      filter: string
      ) {
  const imageRatio = image.width / image.height
      const boxRatio = width / height

      let sourceWidth = image.width
      let sourceHeight = image.height
      let sourceX = 0
      let sourceY = 0

  if (imageRatio > boxRatio) {
        sourceWidth = image.height * boxRatio
    sourceX = (image.width - sourceWidth) / 2
  } else {
        sourceHeight = image.width / boxRatio
    sourceY = (image.height - sourceHeight) / 2
  }

      ctx.save()
      roundedClip(ctx, x, y, width, height, 18)
      ctx.filter = filter
      ctx.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      x,
      y,
      width,
      height
      )
      ctx.restore()
      ctx.filter = "none"
}

      function wrapCanvasText(
      ctx: CanvasRenderingContext2D,
      text: string,
      x: number,
      y: number,
      maxWidth: number,
      lineHeight: number,
      maxLines = 3
      ) {
  const words = text.split(" ")
      let line = ""
      let lines: string[] = []

      for (const word of words) {
    const testLine = line ? `${line} ${word}` : word
      const {width} = ctx.measureText(testLine)

    if (width > maxWidth && line) {
        lines.push(line)
      line = word
    } else {
        line = testLine
      }
  }

      if (line) lines.push(line)
      lines = lines.slice(0, maxLines)

  lines.forEach((textLine, index) => {
        ctx.fillText(textLine, x, y + index * lineHeight)
      })

      return lines.length
}

      function drawRoundedRect(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      width: number,
      height: number,
      radius: number,
      fill: string
      ) {
        roundedPath(ctx, x, y, width, height, radius)
  ctx.fillStyle = fill
      ctx.fill()
}

      function drawBorder(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      width: number,
      height: number,
      radius: number,
      color: string,
      lineWidth: number
      ) {
        ctx.save()
  roundedPath(ctx, x, y, width, height, radius)
      ctx.strokeStyle = color
      ctx.lineWidth = lineWidth
      ctx.stroke()
      ctx.restore()
}

      function drawRoundedBorder(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      width: number,
      height: number,
      radius: number
      ) {
        roundedPath(ctx, x, y, width, height, radius)
  ctx.stroke()
}

      function roundedClip(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      width: number,
      height: number,
      radius: number
      ) {
        roundedPath(ctx, x, y, width, height, radius)
  ctx.clip()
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

      function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
        image.crossOrigin = "anonymous"
    image.onload = () => resolve(image)
        image.onerror = reject
        image.src = src
  })
}