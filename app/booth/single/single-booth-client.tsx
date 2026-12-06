"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowLeft,
  Camera,
  Check,
  Loader2,
  RefreshCcw,
  SlidersHorizontal,
  X,
} from "lucide-react"
import { BoothStepper } from "@/components/booth/BoothStepper"
import { FilterCarousel } from "@/components/booth/FilterCarousel"
import { PropOverlayBar } from "@/components/booth/PropOverlayBar"
import { ShotCountStep } from "@/components/booth/ShotCountStep"
import {
  detectFacePoseLight,
  getCoveredPropStyle,
  getPropTransform,
  type FacePose,
} from "@/lib/booth/face-tracker"
import {
  BOOTH_FILTERS,
  BOOTH_PROPS,
  SINGLE_META_STORAGE_KEY,
  SINGLE_PHOTOS_STORAGE_KEY,
  type ShotCount,
} from "@/lib/booth/filters"

type CameraPermission = "checking" | "granted" | "prompt" | "denied" | "unsupported"

export default function SingleBoothClient() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const viewfinderRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const isStartingRef = useRef(false)
  const [viewfinderSize, setViewfinderSize] = useState({ width: 0, height: 0 })

  const [stepIndex, setStepIndex] = useState<0 | 1>(0)
  const [shotCount, setShotCount] = useState<ShotCount>(3)
  const [selectedFilterId, setSelectedFilterId] = useState<string>("original")
  const [selectedPropId, setSelectedPropId] = useState<string>("none")
  const [dockTab, setDockTab] = useState<"filters" | "props">("filters")
  const [facePose, setFacePose] = useState<FacePose | null>(null)
  const facePoseRef = useRef<FacePose | null>(null)

  const [permission, setPermission] = useState<CameraPermission>("checking")
  const [isCameraReady, setIsCameraReady] = useState(false)
  const [isStartingCamera, setIsStartingCamera] = useState(false)
  const [cameraError, setCameraError] = useState("")
  const [countdown, setCountdown] = useState<number | null>(null)
  const [photos, setPhotos] = useState<string[]>([])
  const [isCapturing, setIsCapturing] = useState(false)
  const [captureMessage, setCaptureMessage] = useState("")
  const [showFlash, setShowFlash] = useState(false)

  const selectedFilter = useMemo(
    () => BOOTH_FILTERS.find((f) => f.id === selectedFilterId) ?? BOOTH_FILTERS[0],
    [selectedFilterId]
  )

  const selectedProp = useMemo(
    () => BOOTH_PROPS.find((p) => p.id === selectedPropId) ?? BOOTH_PROPS[0],
    [selectedPropId]
  )

  const isComplete = photos.length >= shotCount
  const nextShotNumber = Math.min(photos.length + 1, shotCount)

  const nextButtonLabel = useMemo(() => {
    if (isComplete) return "Continue to Strip Studio"
    if (photos.length === shotCount - 1) return `Take Final Photo (${shotCount}/${shotCount})`
    return `Take Photo ${photos.length + 1}`
  }, [isComplete, photos.length, shotCount])

  useEffect(() => {
    if (stepIndex === 1) {
      checkCameraPermission()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex])

  useEffect(() => {
    const el = viewfinderRef.current
    if (!el) return

    const updateSize = () => {
      setViewfinderSize({
        width: el.clientWidth,
        height: el.clientHeight,
      })
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(el)

    return () => observer.disconnect()
  }, [stepIndex, isCameraReady])

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [])

  // Lightweight real-time face tracking loop when a prop is active
  useEffect(() => {
    if (stepIndex !== 1 || !isCameraReady || selectedPropId === "none") {
      facePoseRef.current = null
      return
    }

    let cancelled = false
    let timerId = 0

    const loop = async () => {
      if (cancelled) return
      const video = videoRef.current
      if (video && video.readyState >= 2) {
        const nextPose = await detectFacePoseLight(video)
        if (!cancelled && nextPose) {
          const prev = facePoseRef.current
          const alpha = 0.4
          const smoothed: FacePose = prev
            ? {
                eyes: {
                  x: prev.eyes.x + (nextPose.eyes.x - prev.eyes.x) * alpha,
                  y: prev.eyes.y + (nextPose.eyes.y - prev.eyes.y) * alpha,
                },
                forehead: {
                  x: prev.forehead.x + (nextPose.forehead.x - prev.forehead.x) * alpha,
                  y: prev.forehead.y + (nextPose.forehead.y - prev.forehead.y) * alpha,
                },
                halo: {
                  x: prev.halo.x + (nextPose.halo.x - prev.halo.x) * alpha,
                  y: prev.halo.y + (nextPose.halo.y - prev.halo.y) * alpha,
                },
                eyeDistance:
                  prev.eyeDistance + (nextPose.eyeDistance - prev.eyeDistance) * alpha,
                angle: prev.angle + (nextPose.angle - prev.angle) * alpha,
              }
            : nextPose

          facePoseRef.current = smoothed
          setFacePose(smoothed)
        }
      }

      if (!cancelled) {
        timerId = window.setTimeout(loop, 55)
      }
    }

    loop()

    return () => {
      cancelled = true
      if (timerId) window.clearTimeout(timerId)
    }
  }, [stepIndex, isCameraReady, selectedPropId])

  async function checkCameraPermission() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setPermission("unsupported")
        setCameraError("Your browser does not support camera access.")
        return
      }

      if (!navigator.permissions?.query) {
        setPermission("prompt")
        return
      }

      const status = await navigator.permissions.query({
        name: "camera" as PermissionName,
      })

      setPermission(status.state as CameraPermission)

      if (status.state === "granted") {
        await startCamera()
      }

      status.onchange = () => {
        const state = status.state as CameraPermission
        setPermission(state)

        if (state === "granted" && !streamRef.current) {
          startCamera()
        }

        if (state === "denied") {
          stopCamera()
          setIsCameraReady(false)
          setCameraError(
            "Camera access is blocked. Please allow camera access in your browser settings."
          )
        }
      }
    } catch {
      setPermission("prompt")
    }
  }

  async function requestCameraAccess() {
    await startCamera()
  }

  async function startCamera() {
    if (isStartingRef.current || streamRef.current) return

    try {
      isStartingRef.current = true
      setCameraError("")
      setIsStartingCamera(true)

      if (!navigator.mediaDevices?.getUserMedia) {
        setPermission("unsupported")
        setCameraError("Your browser does not support camera access.")
        setIsCameraReady(false)
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      })

      streamRef.current = stream
      setPermission("granted")

      const video = videoRef.current
      if (!video) return

      video.srcObject = stream

      await new Promise<void>((resolve) => {
        if (video.readyState >= 1) {
          resolve()
          return
        }

        video.onloadedmetadata = () => resolve()
      })

      try {
        await video.play()
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return
        }

        throw error
      }

      setIsCameraReady(true)
    } catch (error) {
      console.error("Camera error:", error)
      setIsCameraReady(false)

      if (error instanceof DOMException) {
        if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
          setPermission("denied")
          setCameraError(
            "Camera access was denied. Please allow camera permission in your browser settings."
          )
          return
        }

        if (error.name === "NotFoundError") {
          setCameraError("No camera was found on this device.")
          return
        }

        if (error.name === "NotReadableError") {
          setCameraError("Your camera is already being used by another app.")
          return
        }
      }

      setCameraError(
        "We could not open your camera. Please try again or refresh the page."
      )
    } finally {
      isStartingRef.current = false
      setIsStartingCamera(false)
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setIsCameraReady(false)

    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }

  function handleSelectShotCount(count: ShotCount) {
    setShotCount(count)
    setPhotos((prev) => (prev.length > count ? prev.slice(0, count) : prev))
    setCaptureMessage("")
  }

  function handleStepClick(index: number) {
    if (index === 0 && !isCapturing) {
      stopCamera()
      setStepIndex(0)
    }
  }

  async function takeNextPhoto() {
    if (!isCameraReady || isCapturing || isComplete) return

    setIsCapturing(true)
    setCaptureMessage("Get ready...")

    await runCountdown()

    const captured = capturePhoto()

    if (captured) {
      const nextCount = photos.length + 1
      if (nextCount >= shotCount) {
        setCaptureMessage("All photos captured! Continue to Strip Studio.")
      } else {
        setCaptureMessage(`Photo ${nextCount}/${shotCount} saved!`)
      }
    } else {
      setCaptureMessage("Could not capture photo. Try again.")
    }

    setCountdown(null)

    window.setTimeout(() => {
      setIsCapturing(false)
    }, 650)
  }

  function runCountdown() {
    return new Promise<void>((resolve) => {
      let value = 3
      setCountdown(value)

      const interval = window.setInterval(() => {
        value -= 1

        if (value <= 0) {
          window.clearInterval(interval)
          setCountdown(null)
          resolve()
          return
        }

        setCountdown(value)
      }, 800)
    })
  }

  function capturePhoto() {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas) return false

    const videoWidth = video.videoWidth
    const videoHeight = video.videoHeight

    if (!videoWidth || !videoHeight) return false

    const targetWidth = 720
    const targetHeight = Math.round((videoHeight / videoWidth) * targetWidth)

    canvas.width = targetWidth
    canvas.height = targetHeight

    const context = canvas.getContext("2d")
    if (!context) return false

    context.save()
    context.filter =
      selectedFilter.canvasFilter === "none" ? "none" : selectedFilter.canvasFilter
    context.translate(targetWidth, 0)
    context.scale(-1, 1)
    context.drawImage(video, 0, 0, targetWidth, targetHeight)
    context.restore()

    if (selectedProp.id !== "none") {
      const transform = getPropTransform(
        selectedProp,
        facePoseRef.current,
        targetWidth,
        targetHeight
      )

      context.save()
      context.translate(transform.x, transform.y)
      context.rotate(transform.angle)
      context.font = `${Math.round(transform.sizePx)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`
      context.textAlign = "center"
      context.textBaseline = "middle"
      context.fillText(selectedProp.emoji, 0, 0)
      context.restore()
    }

    const image = canvas.toDataURL("image/jpeg", 0.84)

    setPhotos((current) => {
      if (current.length >= shotCount) return current
      return [...current, image]
    })

    triggerFlash()

    return true
  }

  function triggerFlash() {
    setShowFlash(true)
    window.setTimeout(() => setShowFlash(false), 220)
  }

  function retakeAll() {
    setPhotos([])
    setCountdown(null)
    setIsCapturing(false)
    setCaptureMessage("")
    setShowFlash(false)
    sessionStorage.removeItem(SINGLE_PHOTOS_STORAGE_KEY)
  }

  function removeShot(indexToRemove: number) {
    setPhotos((current) => current.filter((_, index) => index !== indexToRemove))
    setCaptureMessage("")
  }

  function continueToPreview() {
    if (photos.length !== shotCount) return

    try {
      sessionStorage.setItem(SINGLE_PHOTOS_STORAGE_KEY, JSON.stringify(photos))
      sessionStorage.setItem(
        SINGLE_META_STORAGE_KEY,
        JSON.stringify({
          shotCount,
          filterId: selectedFilterId,
        })
      )
      window.location.href = "/booth/result"
    } catch (error) {
      console.error("Could not save photos for preview:", error)

      alert(
        "Your photos are too large to prepare the preview. Please retake the photos and try again."
      )

      retakeAll()
    }
  }

  const capturedGridClass =
    shotCount === 1
      ? "grid-cols-1 max-w-[160px] mx-auto"
      : shotCount === 2
        ? "grid-cols-2"
        : shotCount === 3
          ? "grid-cols-3"
          : "grid-cols-4"

  return (
    <main className="amoura-page min-h-[100dvh] overflow-x-hidden">
      <section className="relative min-h-[100dvh] px-3 py-3 sm:px-6 sm:py-4 lg:px-8">
        <div className="pointer-events-none absolute right-[-18%] top-[-12%] h-[420px] w-[420px] rounded-full bg-amoura-red/25 blur-[130px]" />
        <div className="pointer-events-none absolute left-[-18%] bottom-[-12%] h-[320px] w-[320px] rounded-full bg-amoura-red-deep/20 blur-[120px]" />

        <div className="relative mx-auto flex min-h-[calc(100dvh-1.5rem)] w-full max-w-7xl flex-col gap-3 pb-40 sm:min-h-[calc(100dvh-2rem)] lg:pb-0">
          {/* Top header */}
          <header className="flex items-center justify-between rounded-2xl border border-amoura-red-soft/20 bg-black/45 px-3 py-2 backdrop-blur-xl sm:rounded-[1.5rem] sm:px-5 sm:py-2.5">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-amoura-muted transition hover:text-amoura-cream sm:gap-2 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </Link>

            <div className="flex items-center gap-2.5">
              {stepIndex === 1 && !isCapturing && (
                <button
                  type="button"
                  onClick={() => {
                    stopCamera()
                    setStepIndex(0)
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-amoura-red-soft/25 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-amoura-pink transition hover:border-amoura-red-soft/50"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {shotCount} {shotCount === 1 ? "Shot" : "Shots"}
                </button>
              )}

              <div className="text-right">
                <p className="amoura-serif text-lg leading-none text-amoura-red-soft sm:text-2xl">
                  Single Mode
                </p>
                <p className="text-[11px] text-amoura-muted sm:text-xs">
                  {stepIndex === 0
                    ? "Step 1 · Choose shots"
                    : `${photos.length}/${shotCount} captured`}
                </p>
              </div>
            </div>
          </header>

          {/* Stepper */}
          <BoothStepper
            currentStepIndex={stepIndex}
            onStepClick={handleStepClick}
          />

          {/* STEP 1: Shot Count Selection */}
          {stepIndex === 0 && (
            <ShotCountStep
              selectedCount={shotCount}
              onSelectCount={handleSelectShotCount}
              onContinue={() => setStepIndex(1)}
            />
          )}

          {/* STEP 2: iPhone-inspired Camera & Side Dock */}
          {stepIndex === 1 && (
            <section className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
              {/* Left: Viewfinder */}
              <div className="relative min-w-0 overflow-hidden rounded-[1.75rem] border border-amoura-red-soft/20 bg-black/50 p-2 shadow-[0_0_70px_rgba(194,31,58,0.14)] backdrop-blur-xl sm:p-3">
                <div
                  ref={viewfinderRef}
                  className="relative flex h-[50dvh] min-h-[290px] items-center justify-center overflow-hidden rounded-[1.35rem] border border-white/10 bg-black sm:h-[58dvh] lg:h-[calc(100dvh-10.5rem)] lg:min-h-[440px]"
                >
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    style={{
                      filter:
                        selectedFilter.cssFilter === "none"
                          ? undefined
                          : selectedFilter.cssFilter,
                    }}
                    className={`h-full w-full scale-x-[-1] object-cover transition-[filter,opacity] duration-200 ${
                      isCameraReady ? "opacity-100" : "opacity-20"
                    }`}
                  />

                  {(permission === "checking" || isStartingCamera) && (
                    <CameraLoadingState />
                  )}

                  {(permission === "prompt" || permission === "unsupported") &&
                    !isStartingCamera &&
                    !isCameraReady && (
                      <CameraPermissionState
                        title={
                          permission === "unsupported"
                            ? "Camera not supported"
                            : "Allow camera access"
                        }
                        text={
                          permission === "unsupported"
                            ? cameraError
                            : "AmoreFrame needs your camera to capture your photobooth photos."
                        }
                        buttonText="Allow Camera"
                        onClick={requestCameraAccess}
                        disabled={permission === "unsupported"}
                      />
                    )}

                  {permission === "denied" && !isStartingCamera && (
                    <CameraPermissionState
                      title="Camera access blocked"
                      text={
                        cameraError ||
                        "Camera permission is blocked. Open your browser site settings and allow camera access."
                      }
                      buttonText="Try Again"
                      onClick={requestCameraAccess}
                    />
                  )}

                  {cameraError &&
                    permission !== "prompt" &&
                    permission !== "denied" &&
                    permission !== "unsupported" &&
                    !isStartingCamera &&
                    !isCameraReady && (
                      <CameraPermissionState
                        title="Camera error"
                        text={cameraError}
                        buttonText="Try Again"
                        onClick={requestCameraAccess}
                      />
                    )}

                  {/* Top floating iOS-style status pills */}
                  {isCameraReady && (
                    <div className="absolute left-3 right-3 top-3 z-10 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 text-[11px] font-semibold text-amoura-cream backdrop-blur-xl sm:text-xs">
                        <span>
                          {nextShotNumber}/{shotCount}
                        </span>
                        <span className="flex items-center gap-1">
                          {Array.from({ length: shotCount }).map((_, idx) => (
                            <span
                              key={idx}
                              className={`h-1.5 w-1.5 rounded-full transition ${
                                idx < photos.length
                                  ? "bg-amoura-red-soft"
                                  : idx === photos.length && !isComplete
                                    ? "bg-white"
                                    : "bg-white/25"
                              }`}
                            />
                          ))}
                        </span>
                      </div>

                      <div className="inline-flex items-center gap-1.5 rounded-full border border-amoura-red-soft/25 bg-black/55 px-3 py-1.5 text-[11px] font-semibold text-amoura-pink backdrop-blur-xl sm:text-xs">
                        <span>{selectedFilter.name}</span>
                        {selectedProp.id !== "none" && (
                          <span>· {selectedProp.emoji}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {captureMessage && countdown === null && (
                    <div className="absolute bottom-3 left-1/2 z-20 w-[calc(100%-2rem)] max-w-xs -translate-x-1/2 rounded-full border border-amoura-red-soft/25 bg-black/75 px-4 py-2 text-center backdrop-blur-xl">
                      <p className="text-xs font-semibold text-amoura-cream">
                        {captureMessage}
                      </p>
                    </div>
                  )}

                  {countdown !== null && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40">
                      <div className="flex h-28 w-28 items-center justify-center rounded-full border border-amoura-red-soft/45 bg-black/70 text-6xl font-bold text-amoura-cream shadow-[0_0_70px_rgba(194,31,58,0.45)] backdrop-blur-xl sm:h-36 sm:w-36 sm:text-7xl">
                        {countdown}
                      </div>
                    </div>
                  )}

                  {/* Live Face-Tracked Prop Overlay */}
                  {isCameraReady && selectedProp.id !== "none" && (() => {
                    const video = videoRef.current
                    const stylePos = getCoveredPropStyle(
                      selectedProp,
                      facePose,
                      viewfinderSize.width,
                      viewfinderSize.height,
                      video?.videoWidth ?? 0,
                      video?.videoHeight ?? 0
                    )

                    return (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute z-10 select-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)] transition-[left,top,font-size] duration-75 ease-out"
                        style={{
                          left: stylePos.left,
                          top: stylePos.top,
                          transform: `translate(-50%, -50%) rotate(${stylePos.angle}rad)`,
                          fontSize: stylePos.fontSize,
                          lineHeight: 1,
                        }}
                      >
                        {selectedProp.emoji}
                      </div>
                    )
                  })()}

                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 z-30 bg-white transition-opacity duration-150 ease-out ${
                      showFlash ? "opacity-90" : "opacity-0"
                    }`}
                  />

                  {isComplete && (
                    <div className="absolute inset-x-4 bottom-4 z-20 rounded-2xl border border-amoura-red-soft/30 bg-black/80 p-3.5 text-center backdrop-blur-xl">
                      <div className="mx-auto mb-1.5 flex h-9 w-9 items-center justify-center rounded-full border border-amoura-red-soft/30 bg-amoura-red/15">
                        <Check className="h-4 w-4 text-amoura-red-soft" />
                      </div>
                      <p className="text-sm font-semibold text-amoura-cream">
                        {shotCount} {shotCount === 1 ? "photo" : "photos"} ready
                      </p>
                    </div>
                  )}
                </div>

                <canvas ref={canvasRef} className="hidden" />
              </div>

              {/* Right: Desktop iPhone-style Side Dock + Mobile Captured Strip */}
              <aside className="flex min-w-0 flex-col gap-3 lg:h-[calc(100dvh-10.5rem)]">
                {/* Desktop iOS Glassmorphic Side Controls */}
                <div className="hidden flex-1 flex-col justify-between gap-3 overflow-hidden rounded-[1.75rem] border border-amoura-red-soft/20 bg-black/55 p-4 backdrop-blur-2xl lg:flex">
                  {/* iOS Segmented Control */}
                  <div className="grid grid-cols-2 rounded-full border border-white/10 bg-white/[0.05] p-1">
                    <button
                      type="button"
                      onClick={() => setDockTab("filters")}
                      className={`min-h-[38px] rounded-full text-xs font-semibold transition ${
                        dockTab === "filters"
                          ? "bg-amoura-red text-white shadow-[0_0_20px_rgba(194,31,58,0.4)]"
                          : "text-amoura-muted hover:text-amoura-cream"
                      }`}
                    >
                      Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => setDockTab("props")}
                      className={`min-h-[38px] rounded-full text-xs font-semibold transition ${
                        dockTab === "props"
                          ? "bg-amoura-red text-white shadow-[0_0_20px_rgba(194,31,58,0.4)]"
                          : "text-amoura-muted hover:text-amoura-cream"
                      }`}
                    >
                      Props 🕶️
                    </button>
                  </div>

                  {/* Interactive iOS-style Picker Grid */}
                  <div className="min-h-0 flex-1 overflow-y-auto pr-0.5 [scrollbar-width:none]">
                    {dockTab === "filters" ? (
                      <div className="grid grid-cols-2 gap-2">
                        {BOOTH_FILTERS.map((filter) => {
                          const active = filter.id === selectedFilterId
                          return (
                            <button
                              key={filter.id}
                              type="button"
                              disabled={isCapturing}
                              onClick={() => setSelectedFilterId(filter.id)}
                              className={`flex min-h-[52px] items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition active:scale-[0.97] disabled:opacity-50 ${
                                active
                                  ? "border-amoura-red-soft bg-amoura-red/20 text-amoura-cream shadow-[0_0_18px_rgba(194,31,58,0.28)]"
                                  : "border-white/10 bg-white/[0.03] text-amoura-muted hover:border-amoura-red-soft/40 hover:text-amoura-cream"
                              }`}
                            >
                              <span
                                className="h-7 w-7 shrink-0 rounded-full border border-white/25"
                                style={{ background: filter.swatch }}
                              />
                              <span className="min-w-0 truncate text-xs font-semibold">
                                {filter.name}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {BOOTH_PROPS.map((prop) => {
                          const active = prop.id === selectedPropId
                          return (
                            <button
                              key={prop.id}
                              type="button"
                              disabled={isCapturing}
                              onClick={() => setSelectedPropId(prop.id)}
                              className={`flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-2xl border p-2 text-center transition active:scale-95 disabled:opacity-50 ${
                                active
                                  ? "border-amoura-red-soft bg-amoura-red/20 text-amoura-cream shadow-[0_0_18px_rgba(194,31,58,0.28)]"
                                  : "border-white/10 bg-white/[0.03] text-amoura-muted hover:border-amoura-red-soft/40 hover:text-amoura-cream"
                              }`}
                            >
                              <span className="text-2xl leading-none">{prop.emoji}</span>
                              <span className="text-[11px] font-semibold leading-tight">
                                {prop.name}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* iPhone-style Shutter Dock */}
                  <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                    {photos.length > 0 ? (
                      <button
                        type="button"
                        onClick={retakeAll}
                        aria-label="Retake all photos"
                        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-amoura-cream transition hover:border-amoura-red-soft/50 active:scale-95"
                      >
                        <RefreshCcw className="h-4 w-4" />
                      </button>
                    ) : (
                      <div className="h-12 w-12 shrink-0" />
                    )}

                    {!isComplete ? (
                      <button
                        type="button"
                        onClick={takeNextPhoto}
                        disabled={!isCameraReady || isCapturing}
                        aria-label={nextButtonLabel}
                        className="group relative flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full border-[3px] border-white/85 p-1 transition active:scale-90 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-amoura-red-soft to-amoura-red text-white shadow-[0_0_24px_rgba(194,31,58,0.5)]">
                          {isCapturing ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <Camera className="h-5 w-5" />
                          )}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={continueToPreview}
                        className="amoura-btn-primary inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
                      >
                        Open Strip Studio
                      </button>
                    )}

                    <div className="w-12 shrink-0 text-right text-xs font-semibold text-amoura-muted">
                      {photos.length}/{shotCount}
                    </div>
                  </div>
                </div>

                {/* Captured Thumbnails Strip */}
                <div className="rounded-2xl border border-amoura-red-soft/20 bg-white/[0.035] p-3 sm:rounded-[1.5rem]">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-amoura-muted">
                      Captured ({photos.length}/{shotCount})
                    </h2>
                  </div>

                  {photos.length === 0 ? (
                    <p className="mt-2 text-center text-xs text-amoura-muted">
                      Tap the shutter to take your first shot.
                    </p>
                  ) : (
                    <div className={`mt-2.5 grid gap-2 ${capturedGridClass}`}>
                      {photos.map((photo, index) => (
                        <div
                          key={`${photo.slice(-20)}-${index}`}
                          className="group relative overflow-hidden rounded-xl border border-white/10 bg-black/30"
                        >
                          <img
                            src={photo}
                            alt={`Photo ${index + 1}`}
                            className="aspect-[4/3] w-full object-cover"
                          />
                          {!isCapturing && (
                            <button
                              type="button"
                              onClick={() => removeShot(index)}
                              className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-amoura-muted transition hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
                              aria-label={`Remove photo ${index + 1}`}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </aside>
            </section>
          )}
        </div>
      </section>

      {/* Fixed mobile iPhone-style thumb dock */}
      {stepIndex === 1 && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t border-amoura-red-soft/20 bg-black/90 px-3 pt-2.5 backdrop-blur-2xl lg:hidden"
          style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
        >
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-2.5">
            {!isComplete && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex rounded-full border border-white/10 bg-white/[0.05] p-0.5">
                    <button
                      type="button"
                      onClick={() => setDockTab("filters")}
                      className={`min-h-[32px] rounded-full px-3 text-[11px] font-semibold transition ${
                        dockTab === "filters"
                          ? "bg-amoura-red text-white"
                          : "text-amoura-muted hover:text-amoura-cream"
                      }`}
                    >
                      Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => setDockTab("props")}
                      className={`min-h-[32px] rounded-full px-3 text-[11px] font-semibold transition ${
                        dockTab === "props"
                          ? "bg-amoura-red text-white"
                          : "text-amoura-muted hover:text-amoura-cream"
                      }`}
                    >
                      Props 🕶️
                    </button>
                  </div>

                  <span className="truncate text-[11px] text-amoura-muted">
                    {dockTab === "filters"
                      ? selectedFilter.name
                      : selectedProp.name}
                  </span>
                </div>

                {dockTab === "filters" ? (
                  <FilterCarousel
                    compact
                    selectedFilterId={selectedFilterId}
                    onSelectFilter={setSelectedFilterId}
                    disabled={isCapturing}
                  />
                ) : (
                  <PropOverlayBar
                    compact
                    selectedPropId={selectedPropId}
                    onSelectProp={setSelectedPropId}
                    disabled={isCapturing}
                  />
                )}
              </>
            )}

            <div className="flex items-center justify-between gap-3">
              {photos.length > 0 ? (
                <button
                  type="button"
                  onClick={retakeAll}
                  aria-label="Retake all photos"
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-amoura-cream"
                >
                  <RefreshCcw className="h-4 w-4" />
                </button>
              ) : (
                <div className="h-12 w-12 shrink-0" />
              )}

              {!isComplete ? (
                <button
                  type="button"
                  onClick={takeNextPhoto}
                  disabled={!isCameraReady || isCapturing}
                  aria-label={nextButtonLabel}
                  className="relative flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full border-[3px] border-white/85 p-1 transition active:scale-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-amoura-red-soft to-amoura-red text-white shadow-[0_0_24px_rgba(194,31,58,0.5)]">
                    {isCapturing ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Camera className="h-5 w-5" />
                    )}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={continueToPreview}
                  className="amoura-btn-primary inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold"
                >
                  Continue to Strip Studio
                </button>
              )}

              <div className="w-12 shrink-0 text-right text-xs font-semibold text-amoura-muted">
                {photos.length}/{shotCount}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

function CameraLoadingState() {
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/75 p-6 text-center">
      <Loader2 className="mb-4 h-8 w-8 animate-spin text-amoura-red-soft" />
      <p className="font-semibold text-amoura-cream">Checking camera...</p>
    </div>
  )
}

function CameraPermissionState({
  title,
  text,
  buttonText,
  onClick,
  disabled = false,
}: {
  title: string
  text: string
  buttonText: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/85 p-5 text-center sm:p-6">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-amoura-red-soft/25 bg-amoura-red/10">
        <Camera className="h-7 w-7 text-amoura-red-soft" />
      </div>

      <h1 className="amoura-serif text-2xl text-amoura-cream sm:text-3xl">{title}</h1>

      <p className="mt-2.5 max-w-md text-sm leading-6 text-amoura-muted">
        {text}
      </p>

      <div className="mt-5 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          className="amoura-btn-primary inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
        >
          {buttonText}
        </button>

        <Link
          href="/dashboard"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-amoura-red-soft/20 bg-black/35 px-6 py-3 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/45"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  )
}
