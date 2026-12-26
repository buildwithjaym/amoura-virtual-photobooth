"use client"

import ResultClient from "@/app/booth/result/result-client"
import { SINGLE_PHOTOS_STORAGE_KEY } from "@/lib/booth/filters"

// TEMPORARY DEV PREVIEW — not part of the committed app.
// Seeds sessionStorage with stand-in shots so the studio can be reviewed
// without walking the whole booth, then renders the real result client.
if (typeof window !== "undefined") {
  if (!sessionStorage.getItem(SINGLE_PHOTOS_STORAGE_KEY)) {
    const canvas = document.createElement("canvas")
    canvas.width = 720
    canvas.height = 960
    const context = canvas.getContext("2d")
    const shots: string[] = []

    if (context) {
      for (let index = 0; index < 3; index += 1) {
        const background = context.createLinearGradient(0, 0, 720, 960)
        background.addColorStop(0, ["#4a1020", "#3a0a18", "#2a0812"][index])
        background.addColorStop(1, "#120609")
        context.fillStyle = background
        context.fillRect(0, 0, 720, 960)

        context.fillStyle = "#f6e7df"
        context.beginPath()
        context.arc(360, 660, 150, 0, Math.PI * 2)
        context.fill()

        context.fillStyle = "#23070d"
        context.beginPath()
        context.arc(308, 630, 16, 0, Math.PI * 2)
        context.arc(412, 630, 16, 0, Math.PI * 2)
        context.fill()

        context.strokeStyle = "#c21f3a"
        context.lineWidth = 10
        context.beginPath()
        context.arc(360, 660, 62, 0.18 * Math.PI, 0.82 * Math.PI)
        context.stroke()

        shots.push(canvas.toDataURL("image/jpeg", 0.8))
      }

      sessionStorage.setItem(SINGLE_PHOTOS_STORAGE_KEY, JSON.stringify(shots))
    }
  }
}

export default function UiCheckResultPage() {
  return <ResultClient />
}
