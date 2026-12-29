import generatedManifest from "./templates.generated.json"

export type StripSlot = {
  /** Pixel coordinates on the template canvas */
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

export type TemplateCategory =
  | "all"
  | "new-year"
  | "housemate"
  | "love"
  | "wizard"
  | "hero"
  | "cards"
  | "classic"

export const TEMPLATE_CATEGORIES: { id: TemplateCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "new-year", label: "New Year 2027" },
  { id: "housemate", label: "Housemate" },
  { id: "love", label: "Cute & Love" },
  { id: "wizard", label: "Wizarding" },
  { id: "hero", label: "Spider-Hero" },
  { id: "cards", label: "Cards" },
  { id: "classic", label: "Classic" },
]

export function getTemplateCategory(template: JpgStripTemplate): Exclude<TemplateCategory, "all"> {
  const id = template.designId
  if (id.startsWith("ny-") || id.startsWith("hny-")) return "new-year"
  if (id.startsWith("pbb-")) return "housemate"
  if (id.startsWith("wizard-")) return "wizard"
  if (id.startsWith("spider-")) return "hero"
  if (id.startsWith("card-")) return "cards"
  if (
    id.startsWith("sky-") ||
    id.startsWith("cloud-") ||
    id.startsWith("pink-") ||
    id.startsWith("strawberry-") ||
    id.startsWith("candy-") ||
    id.startsWith("love-") ||
    id.startsWith("sakura-") ||
    id.startsWith("dreamy-")
  ) {
    return "love"
  }
  return "classic"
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
