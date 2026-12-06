const AUTH_NEXT_STORAGE_KEY = "amoreframe_auth_next"

export function sanitizeNextPath(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "/dashboard"
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/dashboard"
  return raw
}

export function savePendingAuthNext(next: string | null | undefined) {
  if (typeof window === "undefined") return
  const clean = sanitizeNextPath(next)
  if (clean !== "/dashboard") {
    try {
      sessionStorage.setItem(AUTH_NEXT_STORAGE_KEY, clean)
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function readPendingAuthNext(): string | null {
  if (typeof window === "undefined") return null
  try {
    const val = sessionStorage.getItem(AUTH_NEXT_STORAGE_KEY)
    if (!val || !val.startsWith("/") || val.startsWith("//")) return null
    return val
  } catch {
    return null
  }
}

export function clearPendingAuthNext() {
  if (typeof window === "undefined") return
  try {
    sessionStorage.removeItem(AUTH_NEXT_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}
