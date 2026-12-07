"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowLeft,
  Camera,
  Check,
  Clapperboard,
  Loader2,
  RefreshCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react"
import { BoothStepper } from "@/components/booth/BoothStepper"
import {
  CaptureModeToggle,
  type CaptureMode,
} from "@/components/booth/CaptureModeToggle"
import { FilterCarousel } from "@/components/booth/FilterCarousel"
import { MotionClipPreview } from "@/components/booth/MotionClipPreview"
import { ShotCountStep } from "@/components/booth/ShotCountStep"
import {
  BOOTH_FILTERS,
  SINGLE_META_STORAGE_KEY,
  SINGLE_PHOTOS_STORAGE_KEY,
  type ShotCount,
} from "@/lib/booth/filters"
import {
  getMotionCodec,
  isMotionAbortError,
  MOTION_LOOP_SECONDS,
  recordBoomerang,
  type MotionClip,
} from "@/lib/booth/motion"

type CameraPermission = "checking" | "granted" | "prompt" | "denied" | "unsupported"

export default function SingleBoothClient() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const isStartingRef = useRef(false)
  const motionAbortRef = useRef<AbortController | null>(null)
  const motionClipUrlRef = useRef<string | null>(null)
  const captureRunRef = useRef(0)

  const [stepIndex, setStepIndex] = useState<0 | 1>(0)
  const [shotCount, setShotCount] = useState<ShotCount>(3)
  const [selectedFilterId, setSelectedFilterId] = useState<string>("original")
  const [captureMode, setCaptureMode] = useState<CaptureMode>("photo")

  const [permission, setPermission] = useState<CameraPermission>("checking")
  const [isCameraReady, setIsCameraReady] = useState(false)
  const [isStartingCamera, setIsStartingCamera] = useState(false)
  const [cameraError, setCameraError] = useState("")
  const [countdown, setCountdown] = useState<number | null>(null)
  const [photos, setPhotos] = useState<string[]>([])
  const [isCapturing, setIsCapturing] = useState(false)
  const [captureMessage, setCaptureMessage] = useState("")
  const [showFlash, setShowFlash] = useState(false)
  const [motionPhase, setMotionPhase] = useState<"forward" | "reverse" | null>(
    null
  )
  const [motionProgress, setMotionProgress] = useState(0)
  const [motionClip, setMotionClip] = useState<MotionClip | null>(null)
  const [isMotionPreviewOpen, setIsMotionPreviewOpen] = useState(false)
  const [motionError, setMotionError] = useState("")
  const motionSupported = useMemo(() => Boolean(getMotionCodec()), [])

  const selectedFilter = useMemo(
    () => BOOTH_FILTERS.find((f) => f.id === selectedFilterId) ?? BOOTH_FILTERS[0],
    [selectedFilterId]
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
    return () => {
      captureRunRef.current += 1
      motionAbortRef.current?.abort()
      stopCamera()

      if (motionClipUrlRef.current) {
        URL.revokeObjectURL(motionClipUrlRef.current)
        motionClipUrlRef.current = null
      }
    }
  }, [])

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

  function handleCaptureModeChange(mode: CaptureMode) {
    setCaptureMode(mode)
    setMotionError("")
    setCaptureMessage("")
  }

  function handleStepClick(index: number) {
    if (index === 0 && !isCapturing) {
      captureRunRef.current += 1
      motionAbortRef.current?.abort()
      setMotionPhase(null)
      setMotionProgress(0)
      setIsMotionPreviewOpen(false)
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

  async function recordMotion() {
    const video = videoRef.current

    if (!video || !isCameraReady || isCapturing) return

    if (!motionSupported) {
      setMotionError("Boomerang clips aren't supported in this browser.")
      return
    }

    const runId = ++captureRunRef.current

    setIsCapturing(true)
    setCaptureMessage("")
    setMotionError("")
    setMotionPhase(null)
    setMotionProgress(0)

    try {
      await runCountdown()

      if (runId !== captureRunRef.current) return

      const controller = new AbortController()
      motionAbortRef.current = controller

      const clip = await recordBoomerang({
        video,
        filter: selectedFilter.canvasFilter,
        signal: controller.signal,
        onPhase: (phase, progress) => {
          setMotionPhase(phase)
          setMotionProgress(progress)
        },
      })

      if (runId !== captureRunRef.current) {
        URL.revokeObjectURL(clip.url)
        return
      }

      if (motionClipUrlRef.current) {
        URL.revokeObjectURL(motionClipUrlRef.current)
      }

      motionClipUrlRef.current = clip.url
      setMotionClip(clip)
      setIsMotionPreviewOpen(true)
      setCaptureMessage("Boomerang captured!")
    } catch (error) {
      if (!isMotionAbortError(error)) {
        console.error("Motion capture error:", error)
        setMotionError(
          error instanceof Error
            ? error.message
            : "We couldn't record your boomerang. Please try again."
        )
      }
    } finally {
      motionAbortRef.current = null
      setMotionPhase(null)
      setMotionProgress(0)
      setCountdown(null)
      setIsCapturing(false)
    }
  }

  async function saveMotionClip(): Promise<boolean> {
    const clip = motionClip

    if (!clip) return false

    const filename = `amoreframe-motion-${Date.now()}.${clip.extension}`
    const file = new File([clip.blob], filename, { type: clip.mimeType })

    if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "AmoreFrame boomerang" })
        setCaptureMessage("Clip saved to your device.")
        return true
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return false
        // Share can fail on desktop; fall through to a normal download.
      }
    }

    const link = document.createElement("a")
    link.href = clip.url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    setCaptureMessage("Clip saved to your device.")
    return true
  }

  function useMotionFrame() {
    if (!motionClip || photos.length >= shotCount) return

    setPhotos((current) =>
      current.length >= shotCount ? current : [...current, motionClip.poster]
    )
    setCaptureMessage("Frame added to your strip.")
    setIsMotionPreviewOpen(false)
  }

  function retakeMotion() {
    captureRunRef.current += 1
    motionAbortRef.current?.abort()

    if (motionClipUrlRef.current) {
      URL.revokeObjectURL(motionClipUrlRef.current)
      motionClipUrlRef.current = null
    }

    setMotionClip(null)
    setIsMotionPreviewOpen(false)
    setMotionError("")
    setCaptureMessage("")
    setMotionPhase(null)
    setMotionProgress(0)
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

        <div className="relative mx-auto flex min-h-[calc(100dvh-1.5rem)] w-full max-w-7xl flex-col gap-3 pb-52 sm:min-h-[calc(100dvh-2rem)] lg:pb-0">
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
                    : captureMode === "motion"
                      ? `Boomerang mode · ${MOTION_LOOP_SECONDS.toFixed(1)}s loop`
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
                <div className="relative flex h-[50dvh] min-h-[290px] items-center justify-center overflow-hidden rounded-[1.35rem] border border-white/10 bg-black sm:h-[58dvh] lg:h-[calc(100dvh-10.5rem)] lg:min-h-[440px]">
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
                      </div>
                    </div>
                  )}

                  {captureMessage && countdown === null && !motionPhase && (
                    <div className="absolute bottom-3 left-1/2 z-20 w-[calc(100%-2rem)] max-w-xs -translate-x-1/2 rounded-full border border-amoura-red-soft/25 bg-black/75 px-4 py-2 text-center backdrop-blur-xl">
                      <p className="text-xs font-semibold text-amoura-cream">
                        {captureMessage}
                      </p>
                    </div>
                  )}

                  {motionError && countdown === null && !motionPhase && (
                    <div
                      role="status"
                      className="absolute bottom-3 left-1/2 z-20 w-[calc(100%-2rem)] max-w-xs -translate-x-1/2 rounded-2xl border border-amoura-red/45 bg-black/85 px-4 py-2 text-center backdrop-blur-xl"
                    >
                      <p className="text-xs font-semibold text-amoura-red-soft">
                        {motionError}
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

                  {motionPhase && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-black/55 px-6 text-center backdrop-blur-sm">
                      <span className="inline-flex items-center gap-2 rounded-full border border-amoura-red-soft/40 bg-black/70 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-amoura-red-soft">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-amoura-red-soft" />
                        {motionPhase === "forward" ? "Recording" : "Boomerang"}
                      </span>

                      <p className="text-sm font-semibold text-amoura-cream">
                        {motionPhase === "forward"
                          ? "Hold your pose…"
                          : "Looping back…"}
                      </p>

                      <div className="h-1.5 w-44 overflow-hidden rounded-full bg-white/20">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amoura-red-soft to-amoura-red transition-[width] duration-150"
                          style={{
                            width: `${Math.round(
                              (motionPhase === "reverse"
                                ? 0.5 + motionProgress * 0.5
                                : motionProgress * 0.5) * 100
                            )}%`,
                          }}
                        />
                      </div>

                      <p className="text-[11px] text-amoura-muted">
                        Boomerang · {MOTION_LOOP_SECONDS.toFixed(1)}s seamless loop
                      </p>
                    </div>
                  )}

                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 z-30 bg-white transition-opacity duration-150 ease-out ${
                      showFlash ? "opacity-90" : "opacity-0"
                    }`}
                  />

                  {isComplete && !motionPhase && (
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

              {/* Right: Desktop iPhone-style Side Dock + Captured Strip */}
              <aside className="flex min-w-0 flex-col gap-3 lg:h-[calc(100dvh-10.5rem)]">
                {/* Desktop iOS Glassmorphic Side Controls */}
                <div className="hidden min-h-0 flex-1 flex-col justify-between gap-3 overflow-hidden rounded-[1.75rem] border border-amoura-red-soft/20 bg-black/55 p-4 backdrop-blur-2xl lg:flex">
                  <div className="flex items-center justify-between px-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amoura-pink">
                      <Sparkles className="h-3.5 w-3.5 text-amoura-red-soft" />
                      Live Filters
                    </span>
                    <span className="text-xs text-amoura-muted">
                      {selectedFilter.name}
                    </span>
                  </div>

                  {/* Interactive iOS-style Filter Grid */}
                  <div className="min-h-0 flex-1 overflow-y-auto pr-0.5 [scrollbar-width:none]">
                    <div className="grid grid-cols-2 gap-2">
                      {BOOTH_FILTERS.map((filter) => {
                        const active = filter.id === selectedFilterId
                        return (
                          <button
                            key={filter.id}
                            type="button"
                            disabled={isCapturing}
                            onClick={() => setSelectedFilterId(filter.id)}
                            className={`flex min-h-[54px] items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition active:scale-[0.97] disabled:opacity-50 ${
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
                  </div>

                  {/* iPhone-style Shutter Dock */}
                  <div className="space-y-2.5 border-t border-white/10 pt-3">
                    <CaptureModeToggle
                      mode={captureMode}
                      onChange={handleCaptureModeChange}
                      disabled={isCapturing}
                      motionSupported={motionSupported}
                    />

                    {motionError && (
                      <p
                        role="status"
                        className="px-1 text-[11px] font-medium text-amoura-red-soft"
                      >
                        {motionError}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-3">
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

                      {!isComplete || captureMode === "motion" ? (
                        <button
                          type="button"
                          onClick={
                            captureMode === "motion" ? recordMotion : takeNextPhoto
                          }
                          disabled={!isCameraReady || isCapturing}
                          aria-label={
                            captureMode === "motion"
                              ? "Record boomerang clip"
                              : nextButtonLabel
                          }
                          className="group relative flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full border-[3px] border-white/85 p-1 transition active:scale-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-amoura-red-soft to-amoura-red text-white shadow-[0_0_24px_rgba(194,31,58,0.5)]">
                            {isCapturing ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : captureMode === "motion" ? (
                              <Clapperboard className="h-5 w-5" />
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

                      {captureMode === "motion" && isComplete ? (
                        <button
                          type="button"
                          onClick={continueToPreview}
                          className="inline-flex min-h-[44px] w-12 shrink-0 items-center justify-center text-[11px] font-semibold text-amoura-pink underline-offset-2 hover:underline"
                        >
                          Studio
                        </button>
                      ) : (
                        <div className="w-12 shrink-0 text-right text-xs font-semibold text-amoura-muted">
                          {photos.length}/{shotCount}
                        </div>
                      )}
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
                      {captureMode === "motion"
                        ? "Tap the shutter to record a boomerang loop."
                        : "Tap the shutter to take your first shot."}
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

                  {motionClip && (
                    <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-amoura-red-soft/25 bg-black/40 p-2">
                      <video
                        src={motionClip.url}
                        poster={motionClip.poster}
                        muted
                        loop
                        autoPlay
                        playsInline
                        className="h-14 w-10 shrink-0 rounded-lg border border-white/10 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-amoura-cream">
                          Boomerang clip
                        </p>
                        <p className="text-[10px] text-amoura-muted">
                          {motionClip.extension.toUpperCase()} ·{" "}
                          {(motionClip.durationMs / 1000).toFixed(1)}s loop
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsMotionPreviewOpen(true)}
                        className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-full border border-amoura-red-soft/30 bg-white/[0.04] px-3 text-[11px] font-semibold text-amoura-pink transition hover:border-amoura-red-soft/55"
                      >
                        Preview
                      </button>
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
            <CaptureModeToggle
              mode={captureMode}
              onChange={handleCaptureModeChange}
              disabled={isCapturing}
              motionSupported={motionSupported}
            />

            {motionError && (
              <p
                role="status"
                className="px-1 text-[11px] font-medium text-amoura-red-soft"
              >
                {motionError}
              </p>
            )}

            {!isComplete && (
              <FilterCarousel
                compact
                selectedFilterId={selectedFilterId}
                onSelectFilter={setSelectedFilterId}
                disabled={isCapturing}
              />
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

              {!isComplete || captureMode === "motion" ? (
                <button
                  type="button"
                  onClick={
                    captureMode === "motion" ? recordMotion : takeNextPhoto
                  }
                  disabled={!isCameraReady || isCapturing}
                  aria-label={
                    captureMode === "motion"
                      ? "Record boomerang clip"
                      : nextButtonLabel
                  }
                  className="relative flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full border-[3px] border-white/85 p-1 transition active:scale-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-amoura-red-soft to-amoura-red text-white shadow-[0_0_24px_rgba(194,31,58,0.5)]">
                    {isCapturing ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : captureMode === "motion" ? (
                      <Clapperboard className="h-5 w-5" />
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

              {captureMode === "motion" && isComplete ? (
                <button
                  type="button"
                  onClick={continueToPreview}
                  className="inline-flex min-h-[44px] w-12 shrink-0 items-center justify-center text-[11px] font-semibold text-amoura-pink underline-offset-2 hover:underline"
                >
                  Studio
                </button>
              ) : (
                <div className="w-12 shrink-0 text-right text-xs font-semibold text-amoura-muted">
                  {photos.length}/{shotCount}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isMotionPreviewOpen && motionClip && (
        <MotionClipPreview
          clip={motionClip}
          filterName={selectedFilter.name}
          canUseFrame={photos.length < shotCount}
          onSave={saveMotionClip}
          onUseFrame={useMotionFrame}
          onRetake={retakeMotion}
          onClose={() => setIsMotionPreviewOpen(false)}
        />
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
