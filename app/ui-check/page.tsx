"use client"

import SingleBoothClient from "@/app/booth/single/single-booth-client"

// TEMPORARY DEV PREVIEW — not part of the committed app.
// Feeds Single Mode a synthetic canvas camera so the booth can be reviewed in a
// browser that has no physical camera. Delete when the preview is no longer needed.
if (typeof window !== "undefined") {
  const scope = window as unknown as {
    __fakeCameraInstalled?: boolean
    __fakeCameraFrames?: { drawn: number }
  }

  if (!scope.__fakeCameraInstalled) {
    scope.__fakeCameraInstalled = true

    const canvas = document.createElement("canvas")
    canvas.width = 720
    canvas.height = 960
    const context = canvas.getContext("2d")

    scope.__fakeCameraFrames = { drawn: 0 }

    const draw = () => {
      if (!context) return

      const frame = ++scope.__fakeCameraFrames!.drawn

      const background = context.createLinearGradient(0, 0, 0, 960)
      background.addColorStop(0, "#3a0a18")
      background.addColorStop(1, "#120609")
      context.fillStyle = background
      context.fillRect(0, 0, 720, 960)

      // "Face"
      context.fillStyle = "#f6e7df"
      context.beginPath()
      context.arc(360, 700, 150, 0, Math.PI * 2)
      context.fill()

      // Eyes + smile track a moving target so the boomerang reversal is obvious
      const cx = 360 + Math.sin(frame / 22) * 40
      const cy = 660 + Math.cos(frame / 17) * 18
      context.fillStyle = "#23070d"
      context.beginPath()
      context.arc(cx - 52, cy, 16, 0, Math.PI * 2)
      context.arc(cx + 52, cy, 16, 0, Math.PI * 2)
      context.fill()

      context.strokeStyle = "#c21f3a"
      context.lineWidth = 10
      context.beginPath()
      context.arc(cx, cy + 28, 58, 0.18 * Math.PI, 0.82 * Math.PI)
      context.stroke()

      // Orbiting heart ball
      const bx = 360 + Math.sin(frame / 13) * 230
      const by = 330 + Math.cos(frame / 10) * 120
      context.fillStyle = "#ff5f7a"
      context.beginPath()
      context.arc(bx, by, 46, 0, Math.PI * 2)
      context.fill()

      requestAnimationFrame(draw)
    }

    requestAnimationFrame(draw)

    if (navigator.mediaDevices) {
      navigator.mediaDevices.getUserMedia = async () => canvas.captureStream(30)
    }

    const originalQuery = navigator.permissions?.query?.bind(navigator.permissions)

    if (originalQuery) {
      navigator.permissions.query = ((descriptor: PermissionDescriptor) => {
        if (descriptor?.name === "camera") {
          return Promise.resolve({
            name: "camera",
            state: "granted",
            onchange: null,
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => true,
          } as unknown as PermissionStatus)
        }

        return originalQuery(descriptor)
      }) as typeof navigator.permissions.query
    }
  }
}

export default function UiCheckPage() {
  return <SingleBoothClient />
}
