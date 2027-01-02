"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Wifi, WifiOff } from "lucide-react"

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback)
  window.addEventListener("offline", callback)
  return () => {
    window.removeEventListener("online", callback)
    window.removeEventListener("offline", callback)
  }
}

export default function PWARegister() {
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => navigator.onLine,
    () => true
  )
  const [showBackOnline, setShowBackOnline] = useState(false)

  useEffect(() => {
    const handleOnline = () => {
      setShowBackOnline(true)
      window.setTimeout(() => setShowBackOnline(false), 2600)
    }
    window.addEventListener("online", handleOnline)
    return () => window.removeEventListener("online", handleOnline)
  }, [])

  useEffect(() => {
    const captureInstallPrompt = (event: Event) => {
      event.preventDefault()
      ;(
        window as Window & { __amoreframeDeferredPrompt?: Event }
      ).__amoreframeDeferredPrompt = event
      window.dispatchEvent(new Event("amoreframe:installprompt"))
    }
    window.addEventListener("beforeinstallprompt", captureInstallPrompt)
    return () =>
      window.removeEventListener("beforeinstallprompt", captureInstallPrompt)
  }, [])

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return

    // In local development, unregister stale service workers and clear old
    // caches so Turbopack/HMR never serves mismatched SSR vs client chunks.
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((reg) => reg.unregister()))
        )
        .catch(() => {})

      if ("caches" in window) {
        caches
          .keys()
          .then((keys) =>
            Promise.all(
              keys
                .filter((key) => key.startsWith("amoreframe-"))
                .map((key) => caches.delete(key))
            )
          )
          .catch(() => {})
      }
      return
    }

    let activeRegistration: ServiceWorkerRegistration | null = null

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((registration) => {
          activeRegistration = registration
          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing
            if (!newWorker) return
            newWorker.addEventListener("statechange", () => {
              if (
                newWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                newWorker.postMessage({ type: "SKIP_WAITING" })
              }
            })
          })
        })
        .catch(() => {
          // Silently ignore SW registration errors in unsupported/private contexts
        })
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && activeRegistration) {
        void activeRegistration.update().catch(() => {})
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)

    if (document.readyState === "complete") {
      register()
    } else {
      window.addEventListener("load", register, { once: true })
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [])

  return (
    <AnimatePresence>
      {(!isOnline || showBackOnline) && (
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.25 }}
          role="status"
          aria-live="polite"
          className={`pointer-events-none fixed left-1/2 top-3 z-[80] inline-flex -translate-x-1/2 items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md ${
            !isOnline
              ? "border-amoura-red-soft/40 bg-[#1a0509]/92 text-amoura-pink"
              : "border-emerald-400/35 bg-[#071a12]/92 text-emerald-200"
          }`}
        >
          {!isOnline ? (
            <>
              <WifiOff className="h-3.5 w-3.5" />
              Offline mode — cached strips ready
            </>
          ) : (
            <>
              <Wifi className="h-3.5 w-3.5" />
              Back online
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
