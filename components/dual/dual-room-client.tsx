"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  Heart,
  Loader2,
  RefreshCcw,
  Share2,
  Users,
} from "lucide-react"
import { clearPendingAuthNext } from "@/lib/auth/redirect"
import { createClient } from "@/utils/supabase/client"
import {
  getDisplayName,
  getInviteLink,
  getTimeLeft,
} from "@/lib/dual/helpers"
import type {
  DualRoom,
  DualRoomMember,
  DualRoomMemberRole,
} from "@/lib/dual/types"

type Props = {
  roomCode: string
}

export default function DualRoomClient({ roomCode }: Props) {
  // Memoize client so realtime channels & presence never tear down on re-render
  const supabase = useMemo(() => createClient(), [])

  const [room, setRoom] = useState<DualRoom | null>(null)
  const [members, setMembers] = useState<DualRoomMember[]>([])
  const [currentUserId, setCurrentUserId] = useState("")
  const [currentRole, setCurrentRole] = useState<DualRoomMemberRole | null>(null)
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [togglingReady, setTogglingReady] = useState(false)
  const [starting, setStarting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [error, setError] = useState("")
  const [nowMs, setNowMs] = useState(() => Date.now())

  const inviteLink = useMemo(() => getInviteLink(roomCode), [roomCode])

  const hostMember = members.find((member) => member.role === "host") ?? null
  const partnerMember = members.find((member) => member.role === "partner") ?? null
  const currentMember =
    members.find((member) => member.user_id === currentUserId) ?? null

  const isHost = currentRole === "host"
  const partnerOnline =
    !!partnerMember?.user_id && onlineUserIds.includes(partnerMember.user_id)
  const hostOnline =
    !!hostMember?.user_id && onlineUserIds.includes(hostMember.user_id)

  const bothReady = !!hostMember?.is_ready && !!partnerMember?.is_ready
  const canStart = isHost && bothReady && partnerOnline && !starting
  const timeLeft = useMemo(() => {
    if (!room) return "00:00"
    void nowMs
    return getTimeLeft(room.expires_at)
  }, [room, nowMs])

  // Keep expiration timer ticking cleanly once per second
  useEffect(() => {
    if (!room) return
    const interval = window.setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => window.clearInterval(interval)
  }, [room])

  const fetchRoomState = useCallback(async () => {
    const { data: roomData, error: roomError } = await supabase
      .from("dual_rooms")
      .select("*")
      .eq("room_code", roomCode)
      .single()

    if (roomError || !roomData) {
      setRoom(null)
      setMembers([])
      setError("This photobooth room could not be found or may have expired.")
      return
    }

    const { data: memberData, error: memberError } = await supabase
      .from("dual_room_members")
      .select("*")
      .eq("room_id", roomData.id)
      .order("joined_at", { ascending: true })

    if (memberError) {
      setError("We could not load the room members.")
      return
    }

    setRoom(roomData as DualRoom)
    setMembers((memberData ?? []) as DualRoomMember[])
  }, [roomCode, supabase])

  const joinRoom = useCallback(async () => {
    try {
      setLoading(true)
      setError("")

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        window.location.href = `/create-account?next=/booth/dual/room/${roomCode}`
        return
      }

      setCurrentUserId(user.id)
      clearPendingAuthNext()

      const { data: roomData, error: roomError } = await supabase
        .from("dual_rooms")
        .select("*")
        .eq("room_code", roomCode)
        .single()

      if (roomError || !roomData) {
        setError("This session does not exist anymore.")
        return
      }

      if (new Date(roomData.expires_at).getTime() <= Date.now()) {
        setError("This session has expired. Please create a new one.")
        return
      }

      const { data: existingMembers } = await supabase
        .from("dual_room_members")
        .select("*")
        .eq("room_id", roomData.id)
        .order("joined_at", { ascending: true })

      const safeMembers = (existingMembers ?? []) as DualRoomMember[]
      const alreadyJoined = safeMembers.find((member) => member.user_id === user.id)

      let role: DualRoomMemberRole
      let updatedMembers = safeMembers
      let updatedRoom = roomData as DualRoom

      if (alreadyJoined) {
        role = alreadyJoined.role as DualRoomMemberRole

        // Update connected flag in background without blocking initial paint
        if (!alreadyJoined.is_connected) {
          void supabase
            .from("dual_room_members")
            .update({ is_connected: true })
            .eq("id", alreadyJoined.id)
          updatedMembers = safeMembers.map((member) =>
            member.id === alreadyJoined.id
              ? { ...member, is_connected: true }
              : member
          )
        }
      } else {
        const partnerExists = safeMembers.some((member) => member.role === "partner")

        if (roomData.host_user_id === user.id) {
          role = "host"
        } else if (!partnerExists) {
          role = "partner"
        } else {
          setError("This room already has a partner.")
          return
        }

        const displayName = getDisplayName({
          email: user.email,
          user_metadata: user.user_metadata ?? {},
        })

        const { data: insertedMember, error: insertError } = await supabase
          .from("dual_room_members")
          .insert({
            room_id: roomData.id,
            user_id: user.id,
            role,
            display_name: displayName,
            is_ready: false,
            is_connected: true,
          })
          .select("*")
          .single()

        if (insertError) {
          setError("We could not join this room.")
          return
        }

        if (insertedMember) {
          updatedMembers = [...safeMembers, insertedMember as DualRoomMember]
        }

        if (role === "partner") {
          void supabase
            .from("dual_rooms")
            .update({ status: "partner_joined" })
            .eq("id", roomData.id)
          updatedRoom = { ...updatedRoom, status: "partner_joined" }
        }
      }

      setCurrentRole(role)
      setRoom(updatedRoom)
      setMembers(updatedMembers)
    } finally {
      setLoading(false)
    }
  }, [roomCode, supabase])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(inviteLink)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError("We could not copy the invite link.")
    }
  }

  async function copyRoomCode() {
    try {
      await navigator.clipboard.writeText(roomCode)
      setCopiedCode(true)
      window.setTimeout(() => setCopiedCode(false), 1500)
    } catch {
      // Ignore clipboard failure silently
    }
  }

  async function shareInvite() {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: "Join my AmoreFrame Dual Photobooth",
          text: `Hop into my private photobooth room (${roomCode})!`,
          url: inviteLink,
        })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return
        }
      }
    }
    await copyLink()
  }

  async function toggleReady() {
    if (!currentMember || togglingReady) return

    const nextReady = !currentMember.is_ready
    setTogglingReady(true)
    setError("")

    // Optimistic update for instant interactive feel
    setMembers((prev) =>
      prev.map((member) =>
        member.id === currentMember.id
          ? { ...member, is_ready: nextReady }
          : member
      )
    )

    const { error: updateError } = await supabase
      .from("dual_room_members")
      .update({ is_ready: nextReady })
      .eq("id", currentMember.id)

    if (updateError) {
      // Roll back on failure
      setMembers((prev) =>
        prev.map((member) =>
          member.id === currentMember.id
            ? { ...member, is_ready: !nextReady }
            : member
        )
      )
      setError("We could not update your ready status.")
    }

    setTogglingReady(false)
  }

  async function startCaptureStage() {
    if (!room || !canStart) return

    setStarting(true)
    setError("")

    const { error: updateError } = await supabase
      .from("dual_rooms")
      .update({
        status: "ready",
        current_shot: 0,
        countdown_starts_at: null,
      })
      .eq("id", room.id)

    if (updateError) {
      setStarting(false)
      setError("We could not start the capture stage.")
      return
    }

    window.location.href = `/booth/dual/capture/${room.room_code}`
  }

  async function refreshRoom() {
    if (refreshing) return
    setRefreshing(true)
    await fetchRoomState()
    setRefreshing(false)
  }

  useEffect(() => {
    void joinRoom()
  }, [joinRoom])

  useEffect(() => {
    if (!room?.id || !currentUserId) return

    const channel = supabase
      .channel(`dual-room-presence-${room.id}`, {
        config: {
          presence: {
            key: currentUserId,
          },
        },
      })
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState()
        setOnlineUserIds(Object.keys(state))
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "dual_rooms",
          filter: `id=eq.${room.id}`,
        },
        () => {
          void fetchRoomState()
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "dual_room_members",
          filter: `room_id=eq.${room.id}`,
        },
        () => {
          void fetchRoomState()
        }
      )
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            user_id: currentUserId,
            role: currentRole,
            online_at: new Date().toISOString(),
          })
        }
      })

    return () => {
      void channel.untrack()
      void supabase.removeChannel(channel)
    }
  }, [room?.id, currentUserId, currentRole, fetchRoomState, supabase])

  useEffect(() => {
    if (!room) return

    if (room.status === "ready" || room.status === "countdown") {
      window.location.href = `/booth/dual/capture/${room.room_code}`
    }
  }, [room])

  if (loading) {
    return (
      <main className="amoura-page flex min-h-[100dvh] items-center justify-center px-5">
        <div className="w-full max-w-sm rounded-[1.75rem] border border-amoura-red-soft/20 bg-black/50 p-7 text-center backdrop-blur-xl">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-amoura-red-soft" />
          <h1 className="amoura-serif mt-4 text-3xl text-amoura-cream">
            Opening your room...
          </h1>
          <p className="mt-2 text-sm text-amoura-muted">
            Preparing your private dual photobooth.
          </p>
        </div>
      </main>
    )
  }

  if (!room) {
    return (
      <main className="amoura-page flex min-h-[100dvh] items-center justify-center px-5">
        <div className="w-full max-w-md rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/50 p-7 text-center backdrop-blur-xl">
          <Users className="mx-auto h-10 w-10 text-amoura-red-soft" />
          <h1 className="amoura-serif mt-4 text-3xl text-amoura-cream">
            Room unavailable
          </h1>
          <p className="mt-2 text-sm leading-6 text-amoura-muted">
            {error || "This room is no longer available."}
          </p>

          <Link
            href="/booth/dual"
            className="amoura-btn-primary mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full px-6 text-sm font-semibold"
          >
            Create New Session
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="amoura-page min-h-[100dvh] overflow-x-hidden px-3 py-3 sm:px-6 sm:py-5 lg:px-8">
      <section className="mx-auto max-w-5xl">
        {/* Responsive 3-column single-row top bar */}
        <header className="sticky top-2 z-30 rounded-2xl border border-amoura-red-soft/20 bg-black/65 px-2.5 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:rounded-[1.4rem] sm:px-4 sm:py-2.5">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-3">
            <Link
              href="/booth/dual"
              aria-label="Back to Dual Mode"
              className="inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] text-sm font-semibold text-amoura-muted transition hover:border-amoura-red-soft/40 hover:text-amoura-cream sm:h-10 sm:w-auto sm:px-3.5"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Dual Mode</span>
            </Link>

            <button
              type="button"
              onClick={copyRoomCode}
              title="Tap to copy room code"
              className="mx-auto flex min-w-0 max-w-full flex-col items-center rounded-xl px-2 py-0.5 transition hover:bg-white/[0.04] active:scale-[0.98]"
            >
              <span className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-amoura-red-soft sm:text-xs">
                Waiting Room
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amoura-cream sm:text-sm">
                {room.room_code}
                {copiedCode ? (
                  <Check className="h-3 w-3 text-emerald-300" />
                ) : (
                  <Copy className="h-3 w-3 text-amoura-muted" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={refreshRoom}
              disabled={refreshing}
              aria-label="Refresh room status"
              className="inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-full border border-amoura-red-soft/20 bg-black/40 text-xs font-semibold text-amoura-cream transition hover:border-amoura-red-soft/45 disabled:opacity-70 sm:h-10 sm:w-auto sm:px-3.5"
            >
              <RefreshCcw
                className={`h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5 ${
                  refreshing ? "animate-spin text-amoura-red-soft" : ""
                }`}
              />
              <span className="hidden sm:inline">
                {refreshing ? "Syncing" : "Refresh"}
              </span>
            </button>
          </div>
        </header>

        <section className="mt-3.5 grid gap-3.5 sm:mt-4 sm:gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Left: Invite card */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className="rounded-[1.5rem] border border-amoura-red-soft/20 bg-black/45 p-4 backdrop-blur-xl sm:rounded-[1.75rem] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amoura-red-soft/25 bg-amoura-red/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-amoura-red-soft">
                <Heart className="h-3.5 w-3.5" />
                Invite Partner
              </div>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-amoura-muted">
                Expires {timeLeft}
              </span>
            </div>

            <h1 className="amoura-serif mt-3.5 text-3xl leading-[1.08] text-amoura-cream sm:mt-4 sm:text-5xl">
              {partnerMember
                ? partnerOnline
                  ? "You’re both here!"
                  : "Waiting to reconnect"
                : "Waiting for your partner"}
            </h1>

            <p className="mt-2.5 max-w-xl text-sm leading-6 text-amoura-muted sm:mt-3">
              Share this private link. Once both of you tap ready, the host can
              enter the seamless dual capture screen.
            </p>

            <div className="mt-4 rounded-2xl border border-amoura-red-soft/15 bg-black/40 p-3 sm:mt-5 sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-amoura-muted">
                Invite Link
              </p>
              <p className="mt-1.5 break-all font-mono text-xs text-amoura-cream sm:text-sm">
                {inviteLink}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={copyLink}
                className="amoura-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Link copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Link
                  </>
                )}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={shareInvite}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-amoura-red-soft/30 bg-black/40 px-5 text-sm font-semibold text-amoura-cream transition hover:border-amoura-red-soft/60 hover:bg-black/60"
              >
                <Share2 className="h-4 w-4" />
                Share Invite
              </motion.button>
            </div>
          </motion.section>

          {/* Right: Live members & actions */}
          <motion.aside
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.04, ease: "easeOut" }}
            className="flex flex-col justify-between rounded-[1.5rem] border border-amoura-red-soft/20 bg-[radial-gradient(circle_at_top,#25070f_0%,#0a0507_42%,#040404_100%)] p-4 backdrop-blur-xl sm:rounded-[1.75rem] sm:p-6"
          >
            <div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <MemberStatusCard
                  title="Host"
                  name={hostMember?.display_name || "Host"}
                  online={hostOnline}
                  ready={!!hostMember?.is_ready}
                  isYou={hostMember?.user_id === currentUserId}
                />

                <MemberStatusCard
                  title="Partner"
                  name={partnerMember?.display_name || "Waiting..."}
                  online={partnerOnline}
                  ready={!!partnerMember?.is_ready}
                  isYou={partnerMember?.user_id === currentUserId}
                  waiting={!partnerMember}
                />
              </div>

              <AnimatePresence mode="wait">
                {error ? (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-3.5 rounded-2xl border border-rose-300/20 bg-rose-500/10 px-4 py-3 text-xs leading-5 text-rose-200 sm:text-sm"
                  >
                    {error}
                  </motion.div>
                ) : !partnerMember ? (
                  <motion.div
                    key="waiting-partner"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-3.5 rounded-2xl border border-amoura-red-soft/15 bg-black/35 px-4 py-3 text-xs leading-5 text-amoura-muted sm:text-sm"
                  >
                    Partner has not entered yet. Keep this room open and share
                    the invite link.
                  </motion.div>
                ) : !partnerOnline ? (
                  <motion.div
                    key="offline"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-3.5 rounded-2xl border border-amber-300/20 bg-amber-500/10 px-4 py-3 text-xs leading-5 text-amber-100 sm:text-sm"
                  >
                    Partner is offline. Waiting for them to reconnect.
                  </motion.div>
                ) : bothReady ? (
                  <motion.div
                    key="both-ready"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="mt-3.5 rounded-2xl border border-emerald-300/25 bg-emerald-500/12 px-4 py-3 text-xs leading-5 text-emerald-100 sm:text-sm"
                  >
                    Both of you are ready! Start the capture stage when you are
                    set.
                  </motion.div>
                ) : (
                  <motion.div
                    key="ready-hint"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-3.5 rounded-2xl border border-amoura-red-soft/15 bg-black/35 px-4 py-3 text-xs leading-5 text-amoura-muted sm:text-sm"
                  >
                    Tap <span className="font-semibold text-amoura-cream">I’m Ready</span>{" "}
                    when set. The host launches the capture stage.
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Thumb-friendly action stack */}
            <div className="mt-5 grid gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={toggleReady}
                disabled={!currentMember || togglingReady}
                className={`inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${
                  currentMember?.is_ready
                    ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:border-emerald-300/60"
                    : "amoura-btn-primary"
                }`}
              >
                {togglingReady ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : currentMember?.is_ready ? (
                  <>
                    <Check className="h-4 w-4" />
                    You are ready
                  </>
                ) : (
                  <>
                    <Heart className="h-4 w-4" />
                    I’m Ready
                  </>
                )}
              </motion.button>

              {isHost ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={startCaptureStage}
                  disabled={!canStart}
                  className="amoura-btn-primary inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {starting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Opening capture stage...
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4" />
                      Enter Capture Stage
                    </>
                  )}
                </motion.button>
              ) : (
                <div className="inline-flex min-h-[50px] items-center justify-center rounded-full border border-amoura-red-soft/20 bg-black/35 px-5 text-center text-sm font-semibold text-amoura-muted">
                  Waiting for host to start
                </div>
              )}
            </div>
          </motion.aside>
        </section>
      </section>
    </main>
  )
}

function MemberStatusCard({
  title,
  name,
  online,
  ready,
  isYou,
  waiting = false,
}: {
  title: string
  name: string
  online: boolean
  ready: boolean
  isYou: boolean
  waiting?: boolean
}) {
  return (
    <div
      className={`min-w-0 rounded-2xl border p-3.5 transition-colors sm:p-4 ${
        ready
          ? "border-amoura-red-soft/40 bg-amoura-red/10"
          : "border-amoura-red-soft/15 bg-black/35"
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amoura-muted sm:text-xs">
          {title}
        </p>
        {isYou && (
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-amoura-cream">
            You
          </span>
        )}
      </div>

      <p className="mt-1.5 truncate text-base font-semibold text-amoura-cream sm:text-lg">
        {name}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            waiting
              ? "bg-zinc-500/15 text-zinc-300"
              : online
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-amber-500/15 text-amber-200"
          }`}
        >
          <span className="relative flex h-1.5 w-1.5">
            {online && !waiting && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                waiting
                  ? "bg-zinc-400"
                  : online
                    ? "bg-emerald-400"
                    : "bg-amber-300"
              }`}
            />
          </span>
          {waiting ? "Waiting" : online ? "Online" : "Offline"}
        </span>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            ready
              ? "bg-amoura-red/20 text-amoura-pink"
              : "bg-zinc-500/15 text-zinc-300"
          }`}
        >
          {ready && <Check className="h-3 w-3" />}
          {ready ? "Ready" : "Not ready"}
        </span>
      </div>
    </div>
  )
}
