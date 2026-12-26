export type MotionCodec = {
  mimeType: string
  extension: "webm" | "mp4"
}

export type MotionPhase = "forward" | "reverse"

export type MotionClip = {
  blob: Blob
  url: string
  mimeType: string
  extension: "webm" | "mp4"
  poster: string
  width: number
  height: number
  durationMs: number
}

export type RecordBoomerangOptions = {
  video: HTMLVideoElement
  filter?: string
  forwardMs?: number
  fps?: number
  signal?: AbortSignal
  onPhase?: (phase: MotionPhase, progress: number) => void
}

export const MOTION_WIDTH = 720
export const MOTION_HEIGHT = 1280
export const MOTION_FPS = 20
export const MOTION_FORWARD_MS = 2200
export const MOTION_LEAD_MS = 220
export const MOTION_LOOP_MS = (MOTION_FORWARD_MS + MOTION_LEAD_MS) * 2
export const MOTION_LOOP_SECONDS = MOTION_LOOP_MS / 1000
export const MOTION_BITRATE = 6_000_000

/**
 * VP8 is first because real-time canvas capture matters more here than the
 * extra compression VP9 buys. Safari only reports MP4 support, so checking
 * support at runtime is the only reliable option.
 */
const CODEC_LADDER: MotionCodec[] = [
  { mimeType: "video/webm;codecs=vp8", extension: "webm" },
  { mimeType: "video/webm;codecs=vp9", extension: "webm" },
  { mimeType: "video/webm", extension: "webm" },
  { mimeType: "video/mp4;codecs=avc1.42E01E", extension: "mp4" },
  { mimeType: "video/mp4", extension: "mp4" },
]

export function getMotionCodec(): MotionCodec | null {
  if (typeof window === "undefined") return null
  if (typeof MediaRecorder === "undefined") return null
  if (typeof HTMLCanvasElement === "undefined") return null
  if (typeof HTMLCanvasElement.prototype.captureStream !== "function") return null

  for (const codec of CODEC_LADDER) {
    try {
      if (MediaRecorder.isTypeSupported(codec.mimeType)) return codec
    } catch {
      // Some browsers throw on unknown MIME types instead of returning false.
    }
  }

  return null
}

export function isMotionAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError"
}

function abortError() {
  return new DOMException("Motion capture was cancelled.", "AbortError")
}

function delay(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError())
      return
    }

    const onAbort = () => {
      window.clearTimeout(timeoutId)
      reject(abortError())
    }

    const timeoutId = window.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort)
      resolve()
    }, Math.max(0, ms))

    signal?.addEventListener("abort", onAbort, { once: true })
  })
}

function dataUrlToBlob(dataUrl: string) {
  const commaIndex = dataUrl.indexOf(",")
  const meta = commaIndex >= 0 ? dataUrl.slice(0, commaIndex) : ""
  const payload = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl
  const mimeMatch = meta.match(/data:([^;]+)/)
  const mime = mimeMatch?.[1] ?? "image/jpeg"
  const binary = window.atob(payload)
  const bytes = new Uint8Array(binary.length)

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }

  return new Blob([bytes], { type: mime })
}

function getSourceRect(
  video: HTMLVideoElement,
  targetWidth: number,
  targetHeight: number
) {
  const videoWidth = video.videoWidth
  const videoHeight = video.videoHeight
  const targetRatio = targetWidth / targetHeight

  let sourceWidth = videoWidth
  let sourceHeight = videoHeight

  if (videoWidth / videoHeight > targetRatio) {
    sourceWidth = videoHeight * targetRatio
  } else {
    sourceHeight = videoWidth / targetRatio
  }

  return {
    sx: (videoWidth - sourceWidth) / 2,
    sy: (videoHeight - sourceHeight) / 2,
    sw: sourceWidth,
    sh: sourceHeight,
  }
}

export async function recordBoomerang({
  video,
  filter = "none",
  forwardMs = MOTION_FORWARD_MS,
  fps = MOTION_FPS,
  signal,
  onPhase,
}: RecordBoomerangOptions): Promise<MotionClip> {
  const codec = getMotionCodec()

  if (!codec) {
    throw new Error("Boomerang clips aren't supported in this browser.")
  }

  if (!video.videoWidth || !video.videoHeight) {
    throw new Error("The camera isn't ready yet. Please try again.")
  }

  const width = MOTION_WIDTH
  const height = MOTION_HEIGHT
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext("2d")

  if (!context) {
    throw new Error("Could not prepare the motion canvas.")
  }

  const source = getSourceRect(video, width, height)
  const filterValue = filter && filter !== "none" ? filter : "none"

  const drawLiveFrame = () => {
    context.save()
    context.filter = filterValue
    context.translate(width, 0)
    context.scale(-1, 1)
    context.drawImage(video, source.sx, source.sy, source.sw, source.sh, 0, 0, width, height)
    context.restore()
  }

  drawLiveFrame()

  const stream = canvas.captureStream(fps)
  const recorder = new MediaRecorder(stream, {
    mimeType: codec.mimeType,
    videoBitsPerSecond: MOTION_BITRATE,
  })

  const chunks: BlobPart[] = []
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data)
  }

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: codec.mimeType }))
    recorder.onerror = () => reject(new Error("The motion encoder stopped unexpectedly."))
  })

  const frameInterval = 1000 / fps
  const frames: { dataUrl: string; drawnAt: number }[] = []
  let poster = ""
  let recordedMs = Math.round((forwardMs + MOTION_LEAD_MS) * 2)
  let completed = false

  try {
    recorder.start(250)

    // The lead-in and the forward pass are both buffered, so the reverse pass
    // ends exactly on the clip's first frame and the loop has no jump.
    const passStartedAt = performance.now()
    const leadUntil = passStartedAt + MOTION_LEAD_MS

    while (performance.now() < leadUntil) {
      if (signal?.aborted) throw abortError()

      const startedAt = performance.now()
      drawLiveFrame()
      frames.push({
        dataUrl: canvas.toDataURL("image/jpeg", 0.82),
        drawnAt: performance.now(),
      })
      await delay(frameInterval - (performance.now() - startedAt), signal)
    }

    // Forward pass: record live video and buffer compressed frames for the reverse
    // pass. The pass is bounded by wall-clock time rather than a frame count, so the
    // loop keeps a predictable length even when a device draws slower than the target
    // frame rate. JPEG data URLs are used instead of canvas.toBlob because toBlob can
    // stall for hundreds of milliseconds on some browsers, which stretches playback.
    const forwardUntil = passStartedAt + MOTION_LEAD_MS + forwardMs

    while (performance.now() < forwardUntil) {
      if (signal?.aborted) throw abortError()

      const startedAt = performance.now()
      drawLiveFrame()
      frames.push({
        dataUrl: canvas.toDataURL("image/jpeg", 0.84),
        drawnAt: performance.now(),
      })

      onPhase?.(
        "forward",
        Math.min(1, (performance.now() - passStartedAt) / (MOTION_LEAD_MS + forwardMs))
      )
      await delay(frameInterval - (performance.now() - startedAt), signal)
    }

    // The last captured frame doubles as the poster, so no extra JPEG encode runs.
    poster = frames[frames.length - 1]?.dataUrl ?? ""

    if (frames.length < 2) {
      throw new Error("The boomerang clip came out too short. Please try again.")
    }

    // Reverse pass: replay the buffered frames using the time each one was
    // actually on screen, so the reverse half plays at the same speed as the
    // forward half even when a device captures slower than the target rate. The
    // next frame is decoded while the current one is on screen.
    let currentBitmap: ImageBitmap | null = null

    try {
      currentBitmap = await createImageBitmap(
        dataUrlToBlob(frames[frames.length - 1].dataUrl)
      )

      for (let index = frames.length - 1; index >= 0; index -= 1) {
        if (signal?.aborted) throw abortError()

        const startedAt = performance.now()
        const frame = frames[index]
        const nextForwardFrame = frames[index + 1]
        const holdMs = nextForwardFrame
          ? Math.min(500, Math.max(1, nextForwardFrame.drawnAt - frame.drawnAt))
          : frameInterval

        const upcomingBitmapPromise =
          index > 0
            ? createImageBitmap(dataUrlToBlob(frames[index - 1].dataUrl))
            : null

        const bitmapToDraw = currentBitmap
        if (!bitmapToDraw) throw abortError()

        context.filter = "none"
        context.drawImage(bitmapToDraw, 0, 0, width, height)
        bitmapToDraw.close()
        currentBitmap = null

        onPhase?.("reverse", (frames.length - index) / frames.length)

        const remaining = holdMs - (performance.now() - startedAt)

        if (upcomingBitmapPromise) {
          const [, upcomingBitmap] = await Promise.all([
            delay(remaining, signal),
            upcomingBitmapPromise,
          ])
          currentBitmap = upcomingBitmap
        } else {
          await delay(remaining, signal)
        }
      }
    } finally {
      currentBitmap?.close()
    }

    await delay(frameInterval, signal)
    recordedMs = Math.round(performance.now() - passStartedAt)
    completed = true
  } finally {
    if (recorder.state !== "inactive") {
      try {
        recorder.stop()
      } catch {
        // Recorder may already be stopping after a cancelled capture.
      }
    }

    stream.getTracks().forEach((track) => track.stop())
  }

  if (!completed) {
    throw abortError()
  }

  const blob = await stopped

  if (blob.size === 0) {
    throw new Error("The boomerang clip came out empty. Please try again.")
  }

  return {
    blob,
    url: URL.createObjectURL(blob),
    mimeType: codec.mimeType,
    extension: codec.extension,
    poster,
    width,
    height,
    durationMs: recordedMs,
  }
}
