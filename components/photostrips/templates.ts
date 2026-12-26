import generatedManifest from "./templates.generated.json"

export type StripSlot = {
  /** Pixel coordinates on a 600x1800 (2x6 inch @ 300 DPI) template */
  x: number
  y: number
  width: number
  height: number
  radius?: number
}

export type JpgStripTemplate = {
  id: string
  designId: string
  name: string
  subtitle: string
  shotCount: 1 | 2 | 3 | 4
  imageSrc: string
  width: number
  height: number
  slots: StripSlot[]
  popular?: boolean
}

export const STRIP_2X6_WIDTH = 600
export const STRIP_2X6_HEIGHT = 1800

export const JPG_STRIP_TEMPLATES: JpgStripTemplate[] =
  generatedManifest as JpgStripTemplate[]

export function getTemplatesForShotCount(
  shotCount: number
): JpgStripTemplate[] {
  const clamped = Math.max(1, Math.min(4, shotCount)) as 1 | 2 | 3 | 4
  return JPG_STRIP_TEMPLATES.filter((t) => t.shotCount === clamped).sort(
    (a, b) => Number(Boolean(b.popular)) - Number(Boolean(a.popular))
  )
}
