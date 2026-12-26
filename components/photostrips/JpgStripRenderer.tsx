"use client"

import type { FilterOption } from "@/lib/booth/filters"
import type { JpgStripTemplate } from "./templates"

export type DualShotPair = {
  host: string
  partner: string
}

export type StripMediaInput =
  | { mode: "single"; photos: string[] }
  | { mode: "dual"; pairs: DualShotPair[] }

export function JpgStripPreview({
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
  const containerClass =
    fit === "thumb"
      ? "relative w-full overflow-hidden rounded-lg shadow-lg"
      : "relative h-full max-h-full w-auto max-w-full overflow-hidden rounded-xl shadow-2xl"

  return (
    <div
      className={containerClass}
      style={{ aspectRatio: `${template.width} / ${template.height}` }}
    >
      <img
        src={template.imageSrc}
        alt={template.name}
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
                className="block h-full w-full object-cover"
                style={{
                  filter: filter.cssFilter,
                  transition: "filter 250ms ease",
                }}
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
              className="block h-full w-full object-cover"
              style={{
                filter: filter.cssFilter,
                transition: "filter 250ms ease",
              }}
            />
            <img
              src={pair.partner}
              alt={`Partner shot ${index + 1}`}
              className="block h-full w-full object-cover"
              style={{
                filter: filter.cssFilter,
                transition: "filter 250ms ease",
              }}
            />
          </div>
        )
      })}
    </div>
  )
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
  const bgTemplate = await loadImage(template.imageSrc)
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
      if (photoSrc) {
        const img = await loadImage(photoSrc)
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
        const [hostImg, partnerImg] = await Promise.all([
          loadImage(pair.host),
          loadImage(pair.partner),
        ])
        drawImageCover(
          ctx,
          hostImg,
          slot.x,
          slot.y,
          halfW,
          slot.height,
          filter.canvasFilter
        )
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
