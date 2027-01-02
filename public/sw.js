const SHELL_CACHE = "amoreframe-shell-v7"
const ASSET_CACHE = "amoreframe-assets-v7"
const CURRENT_CACHES = [SHELL_CACHE, ASSET_CACHE]
const MAX_ASSET_ENTRIES = 120

const CORE_ASSETS = [
  "/",
  "/booth/single",
  "/booth/result",
  "/offline",
  "/manifest.json",
  "/favicon.ico",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-icon.png",
  "/images/amoreframe-icon.png",
  "/images/amoreframe-wordmark.png",
  "/images/amoreframe-og.png",
  "/images/amoreframe-hero.png",
  "/images/dual-partner-left.jpg",
  "/images/dual-partner-right.jpg",
]

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  if (keys.length <= maxItems) return
  const deleteCount = keys.length - maxItems
  await Promise.all(keys.slice(0, deleteCount).map((key) => cache.delete(key)))
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url)))
      )
  )
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys()
      await Promise.all(
        cacheNames
          .filter((name) => !CURRENT_CACHES.includes(name))
          .map((name) => caches.delete(name))
      )
      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.enable().catch(() => {})
      }
      await self.clients.claim()
    })()
  )
})

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting()
  }
})

function isBypassPath(pathname) {
  return (
    pathname.startsWith("/auth") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/create-account") ||
    pathname.startsWith("/_next/webpack-hmr")
  )
}

function isLocalHost() {
  const host = self.location.hostname
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]"
}

function isCacheFirstAsset(pathname) {
  return (
    pathname.startsWith("/photostrips/") ||
    (!isLocalHost() && pathname.startsWith("/_next/static/")) ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/images/")
  )
}

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (request.method !== "GET") return

  const requestUrl = new URL(request.url)

  // Only handle same-origin requests so Supabase/analytics stay live
  if (requestUrl.origin !== self.location.origin) return

  // Never cache local dev server assets to avoid stale hydration chunks
  if (isLocalHost() && requestUrl.pathname.startsWith("/_next/")) return

  if (isBypassPath(requestUrl.pathname)) return

  // Cache-first for static assets & photostrip templates
  if (isCacheFirstAsset(requestUrl.pathname)) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(async (cache) => {
        const cached = await cache.match(request)
        if (cached) return cached

        try {
          const response = await fetch(request)
          if (response && response.ok && response.type === "basic") {
            cache.put(request, response.clone()).then(() => trimCache(ASSET_CACHE, MAX_ASSET_ENTRIES))
          }
          return response
        } catch {
          return cached || Response.error()
        }
      })
    )
    return
  }

  // Network-first (with navigation preload) for navigations with offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const preloadResponse = await event.preloadResponse
          const response = preloadResponse || (await fetch(request))
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone()
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        } catch {
          const cached = await caches.match(request)
          if (cached) return cached
          const offlineFallback = await caches.match("/offline")
          return offlineFallback || Response.error()
        }
      })()
    )
    return
  }

  // Stale-while-revalidate for other same-origin GET requests
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone()
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached)

      return cached || networkFetch
    })
  )
})
