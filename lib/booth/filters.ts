export type ShotCount = 1 | 2 | 3 | 4

export type FilterOption = {
  id: string
  name: string
  subtitle: string
  swatch: string
  cssFilter: string
  canvasFilter: string
}

export const SHOT_COUNT_OPTIONS: {
  count: ShotCount
  title: string
  subtitle: string
  badge?: string
}[] = [
  {
    count: 1,
    title: "1 Shot",
    subtitle: "Solo hero frame",
  },
  {
    count: 2,
    title: "2 Shots",
    subtitle: "Quick duo strip",
  },
  {
    count: 3,
    title: "3 Shots",
    subtitle: "Classic booth",
    badge: "Popular",
  },
  {
    count: 4,
    title: "4 Shots",
    subtitle: "Full story strip",
    badge: "Best Value",
  },
]

export const BOOTH_FILTERS: FilterOption[] = [
  {
    id: "original",
    name: "Original",
    subtitle: "Natural tone",
    swatch: "linear-gradient(135deg, #f8eeee 0%, #b9a3a6 100%)",
    cssFilter: "none",
    canvasFilter: "none",
  },
  {
    id: "warm",
    name: "Warm Glow",
    subtitle: "Soft & cozy",
    swatch: "linear-gradient(135deg, #f6d3a8 0%, #d98a5f 100%)",
    cssFilter: "sepia(18%) saturate(118%) brightness(103%) contrast(102%)",
    canvasFilter: "sepia(18%) saturate(118%) brightness(103%) contrast(102%)",
  },
  {
    id: "dreamy",
    name: "Dreamy Rosé",
    subtitle: "Romantic tint",
    swatch: "linear-gradient(135deg, #f3a2b1 0%, #ff5f7a 100%)",
    cssFilter:
      "saturate(114%) brightness(104%) contrast(98%) sepia(10%) hue-rotate(-10deg)",
    canvasFilter:
      "saturate(114%) brightness(104%) contrast(98%) sepia(10%) hue-rotate(-10deg)",
  },
  {
    id: "velvet",
    name: "Velvet Noir",
    subtitle: "Moody crimson",
    swatch: "linear-gradient(135deg, #c21f3a 0%, #2a080f 100%)",
    cssFilter: "contrast(114%) saturate(112%) brightness(96%) sepia(8%)",
    canvasFilter: "contrast(114%) saturate(112%) brightness(96%) sepia(8%)",
  },
  {
    id: "vintage",
    name: "Vintage Film",
    subtitle: "90s nostalgia",
    swatch: "linear-gradient(135deg, #d8c3a5 0%, #7d5a4f 100%)",
    cssFilter: "sepia(32%) contrast(106%) brightness(98%) saturate(92%)",
    canvasFilter: "sepia(32%) contrast(106%) brightness(98%) saturate(92%)",
  },
  {
    id: "film",
    name: "B&W Film",
    subtitle: "Classic mono",
    swatch: "linear-gradient(135deg, #e5e5e5 0%, #262626 100%)",
    cssFilter: "grayscale(100%) contrast(110%) brightness(102%)",
    canvasFilter: "grayscale(100%) contrast(110%) brightness(102%)",
  },
  {
    id: "golden",
    name: "Golden Hour",
    subtitle: "Sunlit warmth",
    swatch: "linear-gradient(135deg, #ffe29a 0%, #e07a5f 100%)",
    cssFilter: "sepia(24%) saturate(128%) brightness(105%) contrast(101%)",
    canvasFilter: "sepia(24%) saturate(128%) brightness(105%) contrast(101%)",
  },
  {
    id: "fresh",
    name: "Cool Midnight",
    subtitle: "Crisp & clean",
    swatch: "linear-gradient(135deg, #a8dadc 0%, #3d5a80 100%)",
    cssFilter: "saturate(106%) brightness(103%) contrast(104%) hue-rotate(12deg)",
    canvasFilter: "saturate(106%) brightness(103%) contrast(104%) hue-rotate(12deg)",
  },
]

export const SINGLE_PHOTOS_STORAGE_KEY = "amoreframe_single_photos"
export const SINGLE_META_STORAGE_KEY = "amoreframe_single_meta"

export type SingleSessionMeta = {
  shotCount: ShotCount
  filterId: string
}

export type PropAnchor = "eyes" | "forehead" | "halo"

export type PropOption = {
  id: string
  name: string
  emoji: string
  anchor: PropAnchor
  /** Fallback vertical position as fraction of frame height */
  yRatio: number
  /** Fallback font size as fraction of frame width */
  sizeRatio: number
  /** Multiplier relative to detected eye-to-eye distance */
  faceScale: number
}

export const BOOTH_PROPS: PropOption[] = [
  { id: "none", name: "None", emoji: "🚫", anchor: "eyes", yRatio: 0.4, sizeRatio: 0.16, faceScale: 1 },
  { id: "shades", name: "Shades", emoji: "🕶️", anchor: "eyes", yRatio: 0.42, sizeRatio: 0.22, faceScale: 2.1 },
  { id: "glasses", name: "Glasses", emoji: "👓", anchor: "eyes", yRatio: 0.42, sizeRatio: 0.22, faceScale: 2.1 },
  { id: "nerd", name: "Round", emoji: "🥽", anchor: "eyes", yRatio: 0.42, sizeRatio: 0.21, faceScale: 2.0 },
  { id: "crown", name: "Crown", emoji: "👑", anchor: "forehead", yRatio: 0.18, sizeRatio: 0.16, faceScale: 1.55 },
  { id: "bow", name: "Ribbon", emoji: "🎀", anchor: "forehead", yRatio: 0.2, sizeRatio: 0.15, faceScale: 1.35 },
  { id: "sparkles", name: "Sparkles", emoji: "✨", anchor: "halo", yRatio: 0.2, sizeRatio: 0.14, faceScale: 1.35 },
  { id: "hearts", name: "Hearts", emoji: "💖", anchor: "halo", yRatio: 0.2, sizeRatio: 0.14, faceScale: 1.3 },
  { id: "butterfly", name: "Butterfly", emoji: "🦋", anchor: "halo", yRatio: 0.22, sizeRatio: 0.13, faceScale: 1.25 },
]
