import type { MotionClip } from "./motion"

export type StoredMotionClip = {
  id: string
  blob: Blob
  mimeType: string
  extension: "webm" | "mp4"
  width: number
  height: number
  durationMs: number
  poster: string
  savedAt: number
}

export type LoadedMotionClip = StoredMotionClip & { url: string }

const DB_NAME = "amoreframe-motion"
const DB_VERSION = 1
const STORE_NAME = "clips"
const SINGLE_CLIP_ID = "single"
const MAX_CLIP_AGE_MS = 2 * 60 * 60 * 1000

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Clip storage isn't available in this browser."))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open clip storage."))
  })
}

async function withStore<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const database = await openDatabase()

  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode)
      const request = action(transaction.objectStore(STORE_NAME))

      request.onsuccess = () => resolve(request.result)
      request.onerror = () =>
        reject(request.error ?? new Error("Clip storage failed."))
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Clip storage was interrupted."))
    })
  } finally {
    database.close()
  }
}

/**
 * Keeps the latest boomerang clip for the result page. Blobs can be several
 * megabytes, so IndexedDB is used instead of sessionStorage.
 */
export async function saveSingleMotionClip(clip: MotionClip): Promise<void> {
  const stored: StoredMotionClip = {
    id: SINGLE_CLIP_ID,
    blob: clip.blob,
    mimeType: clip.mimeType,
    extension: clip.extension,
    width: clip.width,
    height: clip.height,
    durationMs: clip.durationMs,
    poster: clip.poster,
    savedAt: Date.now(),
  }

  await withStore("readwrite", (store) => store.put(stored))
}

export async function loadSingleMotionClip(): Promise<LoadedMotionClip | null> {
  const stored = await withStore<StoredMotionClip | undefined>(
    "readonly",
    (store) => store.get(SINGLE_CLIP_ID)
  )

  if (!stored || Date.now() - stored.savedAt > MAX_CLIP_AGE_MS) {
    return null
  }

  return { ...stored, url: URL.createObjectURL(stored.blob) }
}

export async function clearSingleMotionClip(): Promise<void> {
  try {
    await withStore("readwrite", (store) => store.delete(SINGLE_CLIP_ID))
  } catch {
    // Clearing is best-effort; a stale clip is filtered by its savedAt check.
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.download = filename
  link.rel = "noopener"
  link.style.display = "none"
  document.body.appendChild(link)
  link.click()
  link.remove()

  // Keep the URL alive briefly so the download can start in every browser.
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

export function motionClipFilename(extension: string) {
  return `amoreframe-boomerang-${Date.now()}.${extension}`
}
