import type { PropOption } from "@/lib/booth/filters"

export type FacePose = {
  /** Normalized 0..1 coordinates in mirrored selfie space */
  eyes: { x: number; y: number }
  forehead: { x: number; y: number }
  halo: { x: number; y: number }
  /** Normalized eye-to-eye distance (fraction of frame width) */
  eyeDistance: number
  /** Head roll angle in radians */
  angle: number
}

type BrowserFaceDetector = {
  detect: (
    image: HTMLVideoElement
  ) => Promise<Array<{ boundingBox: DOMRectReadOnly }>>
}

let cachedDetector: BrowserFaceDetector | null | undefined = undefined
let offscreenCanvas: HTMLCanvasElement | null = null
let offscreenCtx: CanvasRenderingContext2D | null = null

function getBrowserFaceDetector(): BrowserFaceDetector | null {
  if (cachedDetector !== undefined) return cachedDetector
  if (typeof window === "undefined") return null

  const FaceDetectorCtor = (
    window as unknown as {
      FaceDetector?: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => BrowserFaceDetector
    }
  ).FaceDetector

  if (FaceDetectorCtor) {
    try {
      cachedDetector = new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 1 })
      return cachedDetector
    } catch {
      cachedDetector = null
      return null
    }
  }

  cachedDetector = null
  return null
}

/**
 * Lightweight, zero-dependency face pose detector.
 * Uses native browser FaceDetector when available, with a fast 64x48
 * skin-region centroid fallback so it works everywhere with 0ms startup and 0 WASM.
 */
export async function detectFacePoseLight(
  video: HTMLVideoElement
): Promise<FacePose | null> {
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (!vw || !vh || video.readyState < 2) return null

  const detector = getBrowserFaceDetector()
  if (detector) {
    try {
      const faces = await detector.detect(video)
      const box = faces[0]?.boundingBox
      if (box && box.width > 0 && box.height > 0) {
        // Mirror X for selfie view
        const cx = 1 - (box.x + box.width / 2) / vw
        const topY = box.y / vh
        const boxW = box.width / vw
        const boxH = box.height / vh

        const eyeDistance = Math.max(0.08, Math.min(0.42, boxW * 0.44))
        return {
          eyes: { x: cx, y: topY + boxH * 0.38 },
          forehead: { x: cx, y: topY + boxH * 0.06 },
          halo: { x: cx, y: Math.max(0.05, topY - boxH * 0.04) },
          eyeDistance,
          angle: 0,
        }
      }
    } catch {
      // Fall through to canvas skin-region estimator
    }
  }

  return detectSkinRegionPose(video)
}

function detectSkinRegionPose(video: HTMLVideoElement): FacePose | null {
  const w = 64
  const h = 48

  if (!offscreenCanvas) {
    offscreenCanvas = document.createElement("canvas")
    offscreenCanvas.width = w
    offscreenCanvas.height = h
    offscreenCtx = offscreenCanvas.getContext("2d", { willReadFrequently: true })
  }
  if (!offscreenCtx) return null

  offscreenCtx.save()
  offscreenCtx.translate(w, 0)
  offscreenCtx.scale(-1, 1)
  offscreenCtx.drawImage(video, 0, 0, w, h)
  offscreenCtx.restore()

  const { data } = offscreenCtx.getImageData(0, 0, w, h)

  let sumX = 0
  let sumY = 0
  let count = 0
  let minX = w
  let maxX = 0
  let minY = h
  let maxY = 0

  for (let y = 2; y < h - 2; y += 1) {
    for (let x = 4; x < w - 4; x += 1) {
      const idx = (y * w + x) * 4
      const r = data[idx]
      const g = data[idx + 1]
      const b = data[idx + 2]

      // Simple YCbCr-inspired skin luminance & chrominance check
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
      const lum = 0.299 * r + 0.587 * g + 0.114 * b

      if (lum > 45 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 175) {
        sumX += x
        sumY += y
        count += 1
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }

  if (count < 40) return null

  const cx = sumX / count / w
  const boxW = Math.max(0.16, (maxX - minX) / w)
  const boxH = Math.max(0.2, (maxY - minY) / h)
  const topY = minY / h

  const eyeDistance = Math.max(0.08, Math.min(0.36, boxW * 0.42))

  return {
    eyes: { x: cx, y: Math.min(0.85, topY + boxH * 0.36) },
    forehead: { x: cx, y: Math.max(0.06, topY + boxH * 0.04) },
    halo: { x: cx, y: Math.max(0.04, topY - boxH * 0.05) },
    eyeDistance,
    angle: 0,
  }
}

export function getPropTransform(
  prop: PropOption,
  pose: FacePose | null,
  frameWidth: number,
  frameHeight: number
) {
  if (!pose) {
    return {
      x: frameWidth / 2,
      y: frameHeight * prop.yRatio,
      sizePx: frameWidth * prop.sizeRatio,
      angle: 0,
      isTracked: false,
    }
  }

  const anchorPoint =
    prop.anchor === "eyes"
      ? pose.eyes
      : prop.anchor === "forehead"
        ? pose.forehead
        : pose.halo

  return {
    x: anchorPoint.x * frameWidth,
    y: anchorPoint.y * frameHeight,
    sizePx: pose.eyeDistance * frameWidth * prop.faceScale,
    angle: pose.angle,
    isTracked: true,
  }
}

/**
 * Maps normalized face pose onto an object-cover <video> container in exact pixels,
 * so props fit the user's face identically on any screen aspect ratio.
 */
export function getCoveredPropStyle(
  prop: PropOption,
  pose: FacePose | null,
  containerW: number,
  containerH: number,
  videoW: number,
  videoH: number
) {
  if (!containerW || !containerH) {
    return {
      left: "50%",
      top: `${prop.yRatio * 100}%`,
      fontSize: "4rem",
      angle: 0,
    }
  }

  if (!pose || !videoW || !videoH) {
    return {
      left: `${containerW / 2}px`,
      top: `${containerH * prop.yRatio}px`,
      fontSize: `${Math.round(Math.min(containerW, containerH) * prop.sizeRatio)}px`,
      angle: 0,
    }
  }

  const scale = Math.max(containerW / videoW, containerH / videoH)
  const drawnW = videoW * scale
  const drawnH = videoH * scale
  const offsetX = (containerW - drawnW) / 2
  const offsetY = (containerH - drawnH) / 2

  const anchor =
    prop.anchor === "eyes"
      ? pose.eyes
      : prop.anchor === "forehead"
        ? pose.forehead
        : pose.halo

  const px = offsetX + anchor.x * drawnW
  const py = offsetY + anchor.y * drawnH
  const sizePx = Math.max(28, Math.round(pose.eyeDistance * drawnW * prop.faceScale))

  return {
    left: `${px}px`,
    top: `${py}px`,
    fontSize: `${sizePx}px`,
    angle: pose.angle,
  }
}
