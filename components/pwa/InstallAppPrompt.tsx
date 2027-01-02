"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { AnimatePresence, motion } from "framer-motion"
import {
  Check,
  Download,
  ExternalLink,
  Share,
  Sparkles,
  X,
} from "lucide-react"

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>
}

type BrowserKind =
  | "chrome"
  | "edge"
  | "brave"
  | "opera"
  | "samsung"
  | "firefox"
  | "safari-ios"
  | "safari-macos"
  | "in-app"
  | "other"

type BrowserInfo = {
  kind: BrowserKind
  label: string
  supportsNativePrompt: boolean
  fallbackHint: string
}

const DISMISS_STORAGE_KEY = "amoreframe_pwa_install_dismissed_at"
const DISMISS_DURATION_MS = 3 * 24 * 60 * 60 * 1000

function detectBrowser(): BrowserInfo {
  if (typeof window === "undefined") {
    return {
      kind: "other",
      label: "Browser",
      supportsNativePrompt: false,
      fallbackHint: "Open your browser menu and select Install app.",
    }
  }

  const ua = window.navigator.userAgent
  const nav = window.navigator as Navigator & {
    brave?: { isBrave?: () => Promise<boolean> }
  }

  // In-app webviews (Messenger, Instagram, Facebook, TikTok, LINE)
  if (/FBAN|FBAV|Instagram|Messenger|BytedanceWebview|TikTok|Line\//i.test(ua)) {
    return {
      kind: "in-app",
      label: "In-App Browser",
      supportsNativePrompt: false,
      fallbackHint:
        "Tap the menu (⋯) and choose Open in Chrome or Safari to install the app.",
    }
  }

  const isIos = /iPad|iPhone|iPod/.test(ua)
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome/.test(ua)

  if (isIos && isSafari) {
    return {
      kind: "safari-ios",
      label: "iOS Safari",
      supportsNativePrompt: false,
      fallbackHint: "Tap Share, then Add to Home Screen.",
    }
  }

  if (/Edg\//i.test(ua) || /EdgiOS/i.test(ua)) {
    return {
      kind: "edge",
      label: "Microsoft Edge",
      supportsNativePrompt: true,
      fallbackHint: "Click the App Available icon in the Edge address bar.",
    }
  }

  if (/SamsungBrowser/i.test(ua)) {
    return {
      kind: "samsung",
      label: "Samsung Internet",
      supportsNativePrompt: true,
      fallbackHint: "Tap the download arrow or menu (≡) → Add page to Home screen.",
    }
  }

  if (/OPR\/|Opera/i.test(ua)) {
    return {
      kind: "opera",
      label: "Opera",
      supportsNativePrompt: true,
      fallbackHint: "Open Opera menu and tap Install app.",
    }
  }

  if (/Firefox|FxiOS/i.test(ua)) {
    return {
      kind: "firefox",
      label: "Firefox",
      supportsNativePrompt: false,
      fallbackHint: "Tap the Firefox menu (⋮) and choose Install / Add to Home screen.",
    }
  }

  if (nav.brave) {
    return {
      kind: "brave",
      label: "Brave",
      supportsNativePrompt: true,
      fallbackHint: "Click the install icon in the Brave address bar.",
    }
  }

  if (/Chrome|CriOS/i.test(ua)) {
    return {
      kind: "chrome",
      label: "Google Chrome",
      supportsNativePrompt: true,
      fallbackHint: "Click the install icon in the Chrome address bar (or ⋮ → Install app).",
    }
  }

  if (isSafari) {
    return {
      kind: "safari-macos",
      label: "Safari",
      supportsNativePrompt: false,
      fallbackHint: "In Safari, choose File → Add to Dock.",
    }
  }

  return {
    kind: "other",
    label: "Browser",
    supportsNativePrompt: false,
    fallbackHint: "Open your browser menu and choose Install app.",
  }
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean })
    .standalone
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean(iosStandalone)
  )
}

function wasRecentlyDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY)
    if (!raw) return false
    const ts = Number(raw)
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_DURATION_MS
  } catch {
    return false
  }
}

function getGlobalDeferredPrompt(): BeforeInstallPromptEvent | null {
  if (typeof window === "undefined") return null
  return (
    (
      window as Window & {
        __amoreframeDeferredPrompt?: BeforeInstallPromptEvent
      }
    ).__amoreframeDeferredPrompt ?? null
  )
}

export function InstallAppPrompt() {
  const [browser, setBrowser] = useState<BrowserInfo>(() => ({
    kind: "other",
    label: "Browser",
    supportsNativePrompt: false,
    fallbackHint: "Open your browser menu and choose Install app.",
  }))
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [isInstalling, setIsInstalling] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    if (isStandaloneMode() || wasRecentlyDismissed()) return

    const detected = detectBrowser()
    const syncTimer = window.setTimeout(() => {
      setBrowser(detected)
      const existingPrompt = getGlobalDeferredPrompt()
      if (existingPrompt) {
        setDeferredPrompt(existingPrompt)
      }
    }, 0)

    const handleGlobalPrompt = () => {
      const promptEvent = getGlobalDeferredPrompt()
      if (promptEvent) {
        setDeferredPrompt(promptEvent)
        setShowHint(false)
      }
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      ;(
        window as Window & {
          __amoreframeDeferredPrompt?: BeforeInstallPromptEvent
        }
      ).__amoreframeDeferredPrompt = event as BeforeInstallPromptEvent
      setDeferredPrompt(event as BeforeInstallPromptEvent)
      setShowHint(false)
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
      delete (
        window as Window & {
          __amoreframeDeferredPrompt?: BeforeInstallPromptEvent
        }
      ).__amoreframeDeferredPrompt
      window.setTimeout(() => setIsVisible(false), 1800)
    }

    window.addEventListener("amoreframe:installprompt", handleGlobalPrompt)
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleAppInstalled)

    const autoShowTimer = window.setTimeout(() => {
      if (isStandaloneMode() || wasRecentlyDismissed()) return
      setIsVisible(true)
    }, 1800)

    return () => {
      window.clearTimeout(syncTimer)
      window.clearTimeout(autoShowTimer)
      window.removeEventListener("amoreframe:installprompt", handleGlobalPrompt)
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      )
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  function handleDismiss() {
    setIsVisible(false)
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()))
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }

  async function handleInstallClick() {
    const activePrompt = deferredPrompt ?? getGlobalDeferredPrompt()

    // Always trigger the real native OS/browser install dialog when available
    if (activePrompt) {
      try {
        setIsInstalling(true)
        await activePrompt.prompt()
        const choice = await activePrompt.userChoice
        if (choice.outcome === "accepted") {
          setIsInstalled(true)
          setDeferredPrompt(null)
          delete (
            window as Window & {
              __amoreframeDeferredPrompt?: BeforeInstallPromptEvent
            }
          ).__amoreframeDeferredPrompt
          window.setTimeout(() => setIsVisible(false), 1600)
        } else {
          handleDismiss()
        }
      } catch {
        setShowHint(true)
      } finally {
        setIsInstalling(false)
      }
      return
    }

    // For browsers without native prompt (iOS Safari, Firefox, in-app), show exact tailored step
    setShowHint(true)
  }

  const hasNativePrompt = Boolean(deferredPrompt)

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.aside
          initial={{ opacity: 0, x: 48, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 48, scale: 0.96 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          role="dialog"
          aria-label="Install AmoreFrame app"
          className="fixed bottom-4 left-4 right-4 z-50 sm:bottom-6 sm:left-auto sm:right-6 sm:w-[348px]"
        >
          <div className="relative overflow-hidden rounded-[1.5rem] border border-amoura-red-soft/30 bg-[#120609]/95 p-4 shadow-[0_24px_64px_rgba(0,0,0,0.72),0_0_32px_rgba(194,31,58,0.22)] backdrop-blur-md">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(255,95,122,0.24) 0%, transparent 72%)",
              }}
            />

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close install prompt"
              className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-amoura-muted transition hover:border-amoura-red-soft/40 hover:text-amoura-cream"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative flex items-start gap-3 pr-8">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amoura-red-soft/30 bg-black/55 p-2 shadow-[0_0_20px_rgba(194,31,58,0.25)]">
                <Image
                  src="/images/amoreframe-icon.png"
                  alt="AmoreFrame"
                  width={96}
                  height={96}
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.2em] text-amoura-red-soft">
                    <Sparkles className="h-3 w-3" />
                    {browser.label}
                  </span>
                  {hasNativePrompt && (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                      Ready
                    </span>
                  )}
                </div>

                <h2 className="amoura-serif mt-0.5 text-lg leading-tight text-amoura-cream">
                  Install AmoreFrame
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-amoura-muted">
                  One-tap app launch, fullscreen booth, and offline photostrips.
                </p>
              </div>
            </div>

            {showHint && !hasNativePrompt && !isInstalled && (
              <div className="mt-3 rounded-xl border border-amoura-red-soft/20 bg-black/45 px-3 py-2.5 text-[11px] leading-relaxed text-amoura-cream/90">
                {browser.kind === "safari-ios" ? (
                  <p className="flex items-center gap-1.5">
                    <span>Tap</span>
                    <Share className="inline h-3.5 w-3.5 shrink-0 text-amoura-red-soft" />
                    <span>{browser.fallbackHint}</span>
                  </p>
                ) : (
                  <p className="flex items-start gap-1.5">
                    {browser.kind === "in-app" && (
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amoura-red-soft" />
                    )}
                    <span>{browser.fallbackHint}</span>
                  </p>
                )}
              </div>
            )}

            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleDismiss}
                className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-white/12 bg-white/[0.04] px-4 text-xs font-semibold text-amoura-muted transition hover:border-white/25 hover:text-amoura-cream"
              >
                Not now
              </button>

              <button
                type="button"
                onClick={() => void handleInstallClick()}
                disabled={isInstalling || isInstalled}
                className="amoura-btn-primary inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold shadow-[0_0_20px_rgba(194,31,58,0.36)] disabled:opacity-80"
              >
                {isInstalled ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Installed!
                  </>
                ) : isInstalling ? (
                  "Opening Installer..."
                ) : hasNativePrompt ? (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Install App
                  </>
                ) : showHint ? (
                  "Got it"
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Install App
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
