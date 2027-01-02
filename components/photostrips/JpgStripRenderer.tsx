"use client"

import { memo } from "react"
import type { FilterOption } from "@/lib/booth/filters"
import type { JpgStripTemplate } from "./templates"

export type DualShotPair = {
  host: string
  partner: string
}

export type StripMediaInput =
  | { mode: "single"; photos: string[] }
  | { mode: "dual"; pairs: DualShotPair[] }

export const JpgStripPreview = memo(function JpgStripPreview({
  template,
  media,
  filter,
  fit = "stage",
}: {
  template: JpgStripTemplate
  media: StripMediaInput
  filter: FilterOption
  fit?: "stage" | "thumb"
}) {
  const isThumb = fit === "thumb"
  const containerClass = isThumb
    ? "relative w-full overflow-hidden rounded-lg shadow-md"
    : "relative h-full max-h-full w-auto max-w-full overflow-hidden rounded-xl shadow-2xl"

  const filterStyle =
    filter.cssFilter === "none" ? undefined : filter.cssFilter

  return (
    <div
      className={containerClass}
      style={{ aspectRatio: `${template.width} / ${template.height}` }}
    >
      <img
        src={template.imageSrc}
        alt={template.name}
        loading={isThumb ? "lazy" : "eager"}
        decoding="async"
        className="block h-full w-full object-cover"
      />

      {template.slots.map((slot, index) => {
        const style: React.CSSProperties = {
          left: `${(slot.x / template.width) * 100}%`,
          top: `${(slot.y / template.height) * 100}%`,
          width: `${(slot.width / template.width) * 100}%`,
          height: `${(slot.height / template.height) * 100}%`,
          borderRadius: slot.radius
            ? `${(slot.radius / template.width) * 100}% / ${(slot.radius / template.height) * 100}%`
            : undefined,
        }

        if (media.mode === "single") {
          const photo = media.photos[index % media.photos.length]
          if (!photo) return null

          return (
            <div key={index} className="absolute overflow-hidden" style={style}>
              <img
                src={photo}
                alt={`Shot ${index + 1}`}
                loading={isThumb ? "lazy" : "eager"}
                decoding="async"
                className="block h-full w-full object-cover"
                style={
                  isThumb
                    ? { filter: filterStyle }
                    : {
                        filter: filterStyle,
                        transition: "filter 220ms ease",
                      }
                }
              />
            </div>
          )
        }

        const pair = media.pairs[index % media.pairs.length]
        if (!pair) return null

        return (
          <div
            key={index}
            className="absolute grid grid-cols-2 gap-0 overflow-hidden"
            style={style}
          >
            <img
              src={pair.host}
              alt={`Host shot ${index + 1}`}
              loading={isThumb ? "lazy" : "eager"}
              decoding="async"
              className="block h-full w-full object-cover"
              style={
                isThumb
                  ? { filter: filterStyle }
                  : {
                      filter: filterStyle,
                      transition: "filter 220ms ease",
                    }
              }
            />
            <img
              src={pair.partner}
              alt={`Partner shot ${index + 1}`}
              loading={isThumb ? "lazy" : "eager"}
              decoding="async"
              className="block h-full w-full object-cover"
              style={
                isThumb
                  ? { filter: filterStyle }
                  : {
                      filter: filterStyle,
                      transition: "filter 220ms ease",
                    }
              }
            />
          </div>
        )
      })}
    </div>
  )
})

const templateImageCache = new Map<string, Promise<HTMLImageElement>>()
const MAX_TEMPLATE_CACHE = 48

function loadCachedTemplateImage(src: string): Promise<HTMLImageElement> {
  const existing = templateImageCache.get(src)
  if (existing) {
    // Refresh insertion order for lightweight LRU behavior
    templateImageCache.delete(src)
    templateImageCache.set(src, existing)
    return existing
  }

  const promise = loadImage(src).catch((err) => {
    templateImageCache.delete(src)
    throw err
  })

  if (templateImageCache.size >= MAX_TEMPLATE_CACHE) {
    const oldestKey = templateImageCache.keys().next().value
    if (oldestKey) templateImageCache.delete(oldestKey)
  }

  templateImageCache.set(src, promise)
  return promise
}

export function preloadTemplateImage(src: string) {
  if (typeof window === "undefined" || !src) return
  void loadCachedTemplateImage(src).catch(() => {})
}

export async function drawJpgTemplateStrip({
  ctx,
  template,
  media,
  filter,
}: {
  ctx: CanvasRenderingContext2D
  template: JpgStripTemplate
  media: StripMediaInput
  filter: FilterOption
}) {
  const bgPromise = loadCachedTemplateImage(template.imageSrc)

  const uniqueSources = new Set<string>()
  if (media.mode === "single") {
    for (const src of media.photos) {
      if (src) uniqueSources.add(src)
    }
  } else {
    for (const pair of media.pairs) {
      if (pair.host) uniqueSources.add(pair.host)
      if (pair.partner) uniqueSources.add(pair.partner)
    }
  }

  const loadedMap = new Map<string, HTMLImageElement>()
  const [bgTemplate] = await Promise.all([
    bgPromise,
    ...Array.from(uniqueSources).map(async (src) => {
      const img = await loadImage(src)
      loadedMap.set(src, img)
    }),
  ])

  ctx.drawImage(bgTemplate, 0, 0, template.width, template.height)

  for (let i = 0; i < template.slots.length; i += 1) {
    const slot = template.slots[i]

    ctx.save()
    if (slot.radius && slot.radius > 0) {
      roundedPath(ctx, slot.x, slot.y, slot.width, slot.height, slot.radius)
      ctx.clip()
    }

    if (media.mode === "single") {
      const photoSrc = media.photos[i % media.photos.length]
      const img = photoSrc ? loadedMap.get(photoSrc) : undefined
      if (img) {
        drawImageCover(
          ctx,
          img,
          slot.x,
          slot.y,
          slot.width,
          slot.height,
          filter.canvasFilter
        )
      }
    } else {
      const pair = media.pairs[i % media.pairs.length]
      if (pair) {
        const halfW = slot.width / 2
        const hostImg = loadedMap.get(pair.host)
        const partnerImg = loadedMap.get(pair.partner)
        if (hostImg) {
          drawImageCover(
            ctx,
            hostImg,
            slot.x,
            slot.y,
            halfW,
            slot.height,
            filter.canvasFilter
          )
        }
        if (partnerImg) {
          drawImageCover(
            ctx,
            partnerImg,
            slot.x + halfW,
            slot.y,
            halfW,
            slot.height,
            filter.canvasFilter
          )
        }
      }
    }

    ctx.restore()
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = (err) => reject(err)
    img.src = src
  })
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  filter: string
) {
  const scale = Math.max(dw / img.width, dh / img.height)
  const sw = dw / scale
  const sh = dh / scale
  const sx = (img.width - sw) / 2
  const sy = (img.height - sh) / 2

  ctx.save()
  ctx.filter = filter === "none" ? "none" : filter
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
  ctx.restore()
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
