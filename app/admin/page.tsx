"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  LogIn,
  Mail,
  RefreshCcw,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  Video,
  X,
} from "lucide-react"
import { createClient } from "@/utils/supabase/client"

type DailyStat = {
  date: string
  users: number
  dualrooms?: number
  dualRooms: number
  completedrooms?: number
  completedRooms: number
}

type AdminUserActivity = {
  id: string
  email: string
  name: string | null
  avatar_url: string | null
  provider: string | null
  created_at: string
  last_sign_in_at: string | null
  email_confirmed_at: string | null
}

type RecentRoom = {
  id: string
  room_code: string
  status: string
  current_shot: number
  total_shots: number
  created_at: string
  expires_at: string
  members: number
  host_name?: string | null
  host_email?: string | null
}

type AdminStats = {
  totalUsers: number
  usersToday: number
  usersLast7Days: number
  usersLast30Days: number
  activeUsersToday: number
  activeUsersLast7Days: number
  totalDualRooms: number
  dualRoomsToday: number
  dualRoomsLast7Days: number
  completedDualRooms: number
  activeDualRooms: number
  totalDualMembers: number
  dailyStats: DailyStat[]
  recentSignups: AdminUserActivity[]
  recentLogins: AdminUserActivity[]
  recentRooms: RecentRoom[]
}

const emptyStats: AdminStats = {
  totalUsers: 0,
  usersToday: 0,
  usersLast7Days: 0,
  usersLast30Days: 0,
  activeUsersToday: 0,
  activeUsersLast7Days: 0,
  totalDualRooms: 0,
  dualRoomsToday: 0,
  dualRoomsLast7Days: 0,
  completedDualRooms: 0,
  activeDualRooms: 0,
  totalDualMembers: 0,
  dailyStats: [],
  recentSignups: [],
  recentLogins: [],
  recentRooms: [],
}

type AdminTab = "all" | "logins" | "signups" | "rooms"

export default function AdminDashboardPage() {
  const supabase = useMemo(() => createClient(), [])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [stats, setStats] = useState<AdminStats>(emptyStats)
  const [hasExtendedStats, setHasExtendedStats] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [error, setError] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState<AdminTab>("all")

  const loadStats = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true)
        } else {
          setLoading(true)
        }

        setError("")

        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          window.location.href = "/create-account?next=/admin"
          return
        }

        const [rpcRes, signupsRes, loginsRes] = await Promise.all([
          supabase.rpc("get_admin_dashboard_stats"),
          supabase
            .from("profiles")
            .select(
              "id, email, full_name, avatar_url, provider, created_at, last_sign_in_at, email_confirmed_at"
            )
            .order("created_at", { ascending: false })
            .limit(20),
          supabase
            .from("profiles")
            .select(
              "id, email, full_name, avatar_url, provider, created_at, last_sign_in_at, email_confirmed_at"
            )
            .not("last_sign_in_at", "is", null)
            .order("last_sign_in_at", { ascending: false })
            .limit(20),
        ])

        if (rpcRes.error) {
          console.error("Admin stats error:", rpcRes.error)
          setError(
            "You are not allowed to view this dashboard, or the admin analytics SQL function is not installed correctly."
          )
          return
        }

        const parsed = (rpcRes.data ?? {}) as Partial<AdminStats>

        const mapProfileRow = (row: {
          id: string
          email: string | null
          full_name: string | null
          avatar_url: string | null
          provider: string | null
          created_at: string
          last_sign_in_at: string | null
          email_confirmed_at: string | null
        }): AdminUserActivity => ({
          id: row.id,
          email: row.email ?? "",
          name: row.full_name,
          avatar_url: row.avatar_url,
          provider: row.provider,
          created_at: row.created_at,
          last_sign_in_at: row.last_sign_in_at,
          email_confirmed_at: row.email_confirmed_at,
        })

        const profileSignups =
          !signupsRes.error && Array.isArray(signupsRes.data)
            ? signupsRes.data.map(mapProfileRow)
            : []
        const profileLogins =
          !loginsRes.error && Array.isArray(loginsRes.data)
            ? loginsRes.data.map(mapProfileRow)
            : []

        const resolvedSignups =
          profileSignups.length > 0
            ? profileSignups
            : (parsed.recentSignups ?? [])
        const resolvedLogins =
          profileLogins.length > 0
            ? profileLogins
            : (parsed.recentLogins ?? [])

        const startOfToday = new Date()
        startOfToday.setHours(0, 0, 0, 0)
        const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000

        const computedActiveToday = resolvedLogins.filter(
          (u) =>
            u.last_sign_in_at &&
            new Date(u.last_sign_in_at).getTime() >= startOfToday.getTime()
        ).length
        const computedActive7d = resolvedLogins.filter(
          (u) =>
            u.last_sign_in_at &&
            new Date(u.last_sign_in_at).getTime() >= sevenDaysAgo
        ).length

        const extendedReady =
          (!signupsRes.error && Array.isArray(signupsRes.data)) ||
          (!loginsRes.error && Array.isArray(loginsRes.data)) ||
          (Array.isArray(parsed.recentSignups) &&
            Array.isArray(parsed.recentLogins))

        setHasExtendedStats(extendedReady)
        setStats({
          ...emptyStats,
          ...parsed,
          activeUsersToday: parsed.activeUsersToday ?? computedActiveToday,
          activeUsersLast7Days: parsed.activeUsersLast7Days ?? computedActive7d,
          dailyStats: normalizeDailyStats(parsed.dailyStats ?? []),
          recentSignups: resolvedSignups,
          recentLogins: resolvedLogins,
          recentRooms: parsed.recentRooms ?? [],
        })
        setLastUpdated(new Date())
      } catch (err) {
        console.error("Admin load error:", err)
        setError("Something went wrong while loading the admin dashboard.")
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [supabase]
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadStats()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loadStats])

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredSignups = useMemo(() => {
    if (!normalizedQuery) return stats.recentSignups
    return stats.recentSignups.filter(
      (u) =>
        (u.name ?? "").toLowerCase().includes(normalizedQuery) ||
        (u.email ?? "").toLowerCase().includes(normalizedQuery) ||
        (u.provider ?? "").toLowerCase().includes(normalizedQuery)
    )
  }, [stats.recentSignups, normalizedQuery])

  const filteredLogins = useMemo(() => {
    if (!normalizedQuery) return stats.recentLogins
    return stats.recentLogins.filter(
      (u) =>
        (u.name ?? "").toLowerCase().includes(normalizedQuery) ||
        (u.email ?? "").toLowerCase().includes(normalizedQuery) ||
        (u.provider ?? "").toLowerCase().includes(normalizedQuery)
    )
  }, [stats.recentLogins, normalizedQuery])

  const filteredRooms = useMemo(() => {
    if (!normalizedQuery) return stats.recentRooms
    return stats.recentRooms.filter(
      (r) =>
        r.room_code.toLowerCase().includes(normalizedQuery) ||
        r.status.toLowerCase().includes(normalizedQuery) ||
        (r.host_name ?? "").toLowerCase().includes(normalizedQuery) ||
        (r.host_email ?? "").toLowerCase().includes(normalizedQuery)
    )
  }, [stats.recentRooms, normalizedQuery])

  const completionRate = calculateCompletionRate(
    stats.completedDualRooms,
    stats.totalDualRooms
  )

  const activeRate = calculateCompletionRate(
    stats.activeDualRooms,
    Math.max(stats.totalDualRooms, 1)
  )

  const maxUsers = Math.max(1, ...stats.dailyStats.map((item) => item.users ?? 0))
  const maxRooms = Math.max(
    1,
    ...stats.dailyStats.map((item) => item.dualRooms ?? 0)
  )

  if (loading) {
    return (
      <main className="amoura-page flex min-h-[100dvh] items-center justify-center px-6">
        <div className="rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/50 p-8 text-center backdrop-blur-md">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-amoura-red-soft" />
          <p className="mt-4 font-semibold text-amoura-cream">
            Loading admin dashboard...
          </p>
          <p className="mt-2 text-sm text-amoura-muted">
            Checking AmoreFrame signups, logins, and activity.
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="amoura-page min-h-[100dvh] overflow-x-hidden px-3 py-4 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-7xl space-y-5">
        {/* Header — Refresh pinned cleanly at top-right on both mobile & desktop */}
        <header className="relative isolate overflow-hidden rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/55 p-4 backdrop-blur-md sm:rounded-[1.75rem] sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 -z-10 h-64 w-64 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(194,31,58,0.28) 0%, transparent 70%)",
            }}
          />

          {/* Top Row: Back link left, Refresh button top-right */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[38px] items-center gap-2 text-xs font-semibold text-amoura-muted transition hover:text-amoura-cream sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back to dashboard</span>
              <span className="sm:hidden">Back</span>
            </Link>

            <div className="flex items-center gap-2.5">
              {lastUpdated && (
                <p className="hidden items-center gap-1.5 text-xs text-amoura-muted sm:inline-flex">
                  <Clock className="h-3.5 w-3.5 text-amoura-red-soft" />
                  Updated {formatTimeOnly(lastUpdated)}
                </p>
              )}

              <button
                type="button"
                onClick={() => void loadStats(true)}
                disabled={refreshing}
                aria-label="Refresh admin data"
                className="amoura-btn-primary inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[42px] sm:px-5 sm:text-sm"
              >
                {refreshing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCcw className="h-4 w-4" />
                )}
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amoura-red-soft/25 bg-amoura-red/10 text-amoura-red-soft shadow-[0_0_28px_rgba(194,31,58,0.18)] sm:h-14 sm:w-14">
              <ShieldCheck className="h-5 w-5 sm:h-7 sm:w-7" />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-amoura-red-soft sm:text-[11px]">
                AmoreFrame Admin
              </p>
              <h1 className="amoura-serif text-2xl leading-none text-amoura-cream sm:text-4xl lg:text-5xl">
                Site Monitoring
              </h1>
              <p className="mt-1 text-xs text-amoura-muted sm:mt-1.5 sm:text-sm">
                See who signed up, who logged in recently, and live Dual Mode rooms.
              </p>
              {lastUpdated && (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-amoura-muted/85 sm:hidden">
                  <Clock className="h-3 w-3 text-amoura-red-soft" />
                  Updated {formatTimeOnly(lastUpdated)}
                </p>
              )}
            </div>
          </div>
        </header>

        {error && (
          <div className="rounded-[1.4rem] border border-rose-300/20 bg-rose-500/10 p-4 text-sm leading-6 text-rose-200">
            {error}
          </div>
        )}

        {!error && !hasExtendedStats && (
          <div className="flex items-start gap-3 rounded-[1.4rem] border border-amber-400/25 bg-amber-500/10 p-4 text-xs leading-6 text-amber-100 sm:text-sm">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <p className="font-semibold text-amber-200">
                Run the updated SQL function to unlock Recent Signups &amp; Recent Logins
              </p>
              <p className="mt-0.5 text-amber-100/80">
                Your Supabase database is still using the older{" "}
                <code className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-xs">
                  get_admin_dashboard_stats()
                </code>{" "}
                function. Paste the updated function from{" "}
                <code className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-xs">
                  schema.sql
                </code>{" "}
                into the Supabase SQL Editor and click Refresh Data.
              </p>
            </div>
          </div>
        )}

        {/* Top KPI Cards — 2x2 grid on mobile, 4-across on desktop */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
          <MetricCard
            icon={Users}
            label="Total Users"
            value={stats.totalUsers}
            subtext={`+${stats.usersToday} today`}
            footer={`${stats.usersLast7Days} this week · ${stats.usersLast30Days} (30d)`}
          />

          <MetricCard
            icon={LogIn}
            label="Recent Logins"
            value={hasExtendedStats ? stats.activeUsersToday : stats.usersToday}
            subtext={
              hasExtendedStats
                ? `${stats.activeUsersLast7Days} in 7 days`
                : "Needs profile sync"
            }
            footer="Signed in recently"
            badgeLabel="Today"
          />

          <MetricCard
            icon={Video}
            label="Dual Rooms"
            value={stats.totalDualRooms}
            subtext={`+${stats.dualRoomsToday} today`}
            footer={`${stats.activeDualRooms} active · ${stats.dualRoomsLast7Days} (7d)`}
          />

          <MetricCard
            icon={CheckCircle2}
            label="Completed"
            value={stats.completedDualRooms}
            subtext={`${completionRate}% rate`}
            footer={`${stats.totalDualMembers} members joined`}
          />
        </section>

        {/* Charts — quick 7-day trend scan directly beneath KPIs */}
        <section className="grid gap-5 xl:grid-cols-2">
          <GraphCard
            title="User Growth"
            eyebrow="Last 7 Days"
            icon={Users}
            data={stats.dailyStats}
            maxValue={maxUsers}
            valueKey="users"
            valueLabel="users"
          />

          <GraphCard
            title="Dual Mode Usage"
            eyebrow="Last 7 Days"
            icon={Video}
            data={stats.dailyStats}
            maxValue={maxRooms}
            valueKey="dualRooms"
            valueLabel="rooms"
          />
        </section>

        {/* Health & Daily Summary */}
        <section className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="rounded-[1.75rem] border border-amoura-red-soft/20 bg-black/50 p-5 backdrop-blur-md">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amoura-red-soft">
                  Sessions
                </p>
                <h2 className="amoura-serif text-2xl text-amoura-cream sm:text-3xl">
                  Dual Mode Health
                </h2>
              </div>

              <Activity className="h-6 w-6 text-amoura-red-soft" />
            </div>

            <div className="grid gap-3.5">
              <ProgressStat
                label="Completed Sessions"
                value={stats.completedDualRooms}
                percent={completionRate}
              />

              <ProgressStat
                label="Active Rooms"
                value={stats.activeDualRooms}
                percent={activeRate}
              />

              <ProgressStat
                label="Members Joined"
                value={stats.totalDualMembers}
                percent={Math.min(
                  100,
                  calculateCompletionRate(
                    stats.totalDualMembers,
                    Math.max(stats.totalDualRooms * 2, 1)
                  )
                )}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <SmallMetric
                icon={CalendarDays}
                label="Rooms Today"
                value={stats.dualRoomsToday}
              />
              <SmallMetric
                icon={BarChart3}
                label="Rooms This Week"
                value={stats.dualRoomsLast7Days}
              />
              <SmallMetric
                icon={Users}
                label="Signups Today"
                value={stats.usersToday}
              />
              <SmallMetric
                icon={Clock}
                label="Active Rooms"
                value={stats.activeDualRooms}
              />
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-amoura-red-soft/20 bg-black/50 p-5 backdrop-blur-md">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amoura-red-soft">
                  Overview
                </p>
                <h2 className="amoura-serif text-2xl text-amoura-cream sm:text-3xl">
                  Daily Summary
                </h2>
              </div>

              <BarChart3 className="h-6 w-6 text-amoura-red-soft" />
            </div>

            <div className="space-y-3">
              {stats.dailyStats.length > 0 ? (
                stats.dailyStats.map((item) => (
                  <DailySummaryRow key={item.date} item={item} />
                ))
              ) : (
                <EmptyState text="No daily analytics yet." />
              )}
            </div>
          </div>
        </section>

        {/* People Monitoring Toolbar: Tabs + Live Search */}
        <section className="rounded-[1.6rem] border border-amoura-red-soft/20 bg-black/50 p-4 backdrop-blur-md sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 [scrollbar-width:none]">
              <TabButton
                active={activeTab === "all"}
                onClick={() => setActiveTab("all")}
                label="All Activity"
              />
              <TabButton
                active={activeTab === "logins"}
                onClick={() => setActiveTab("logins")}
                label="Recent Logins"
                count={stats.recentLogins.length}
              />
              <TabButton
                active={activeTab === "signups"}
                onClick={() => setActiveTab("signups")}
                label="Recent Signups"
                count={stats.recentSignups.length}
              />
              <TabButton
                active={activeTab === "rooms"}
                onClick={() => setActiveTab("rooms")}
                label="Dual Rooms"
                count={stats.recentRooms.length}
              />
            </div>

            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amoura-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, or room..."
                className="min-h-[42px] w-full rounded-full border border-white/12 bg-black/45 pl-10 pr-9 text-sm text-amoura-cream placeholder:text-amoura-muted/70 outline-none transition focus:border-amoura-red-soft/60 focus:ring-2 focus:ring-amoura-red-soft/25"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-amoura-muted transition hover:bg-white/10 hover:text-amoura-cream"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Recent Logins & Recent Signups */}
        {(activeTab === "all" ||
          activeTab === "logins" ||
          activeTab === "signups") && (
            <section
              className={`grid gap-5 ${activeTab === "all" ? "xl:grid-cols-2" : "grid-cols-1"
                }`}
            >
              {(activeTab === "all" || activeTab === "logins") && (
                <UserActivityCard
                  title="Recent Logins"
                  eyebrow="Who Signed In Lately"
                  icon={LogIn}
                  users={filteredLogins}
                  mode="login"
                  emptyText={
                    normalizedQuery
                      ? "No logins match your search."
                      : hasExtendedStats
                        ? "No login history recorded yet."
                        : "Update schema.sql in Supabase to display recent logins."
                  }
                />
              )}

              {(activeTab === "all" || activeTab === "signups") && (
                <UserActivityCard
                  title="Recent Signups"
                  eyebrow="Newest Accounts"
                  icon={UserPlus}
                  users={filteredSignups}
                  mode="signup"
                  emptyText={
                    normalizedQuery
                      ? "No signups match your search."
                      : hasExtendedStats
                        ? "No user signups yet."
                        : "Update schema.sql in Supabase to display recent signups."
                  }
                />
              )}
            </section>
          )}

        {/* Recent Activity — Recent Dual Rooms table LAST */}
        {(activeTab === "all" || activeTab === "rooms") && (
          <section className="rounded-[1.75rem] border border-amoura-red-soft/20 bg-black/50 p-5 backdrop-blur-md">
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amoura-red-soft">
                  Recent Activity
                </p>
                <h2 className="amoura-serif text-2xl text-amoura-cream sm:text-3xl">
                  Recent Dual Rooms
                </h2>
              </div>

              <Camera className="hidden h-6 w-6 text-amoura-red-soft sm:block" />
            </div>

            {/* Mobile Card List (avoids awkward horizontal table scrolling on phones) */}
            <div className="space-y-2.5 md:hidden">
              {filteredRooms.length > 0 ? (
                filteredRooms.map((room) => (
                  <div
                    key={`mobile-${room.id}`}
                    className="rounded-2xl border border-white/10 bg-white/[0.035] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold tracking-wider text-amoura-pink">
                        {room.room_code}
                      </span>
                      <StatusBadge status={room.status} />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-amoura-cream">
                          {room.host_name || "Member"}
                        </p>
                        {room.host_email && (
                          <p className="truncate text-[11px] text-amoura-muted">
                            {room.host_email}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-amoura-cream">
                        {room.current_shot}/{room.total_shots} · {room.members}p
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2 text-[11px] text-amoura-muted">
                      <span>{formatRelativeTime(room.created_at)}</span>
                      <span>Exp {formatDateTime(room.expires_at)}</span>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  text={
                    normalizedQuery
                      ? "No rooms match your search."
                      : "No Dual Mode rooms have been created yet."
                  }
                />
              )}
            </div>

            {/* Desktop/Tablet Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[780px] border-separate border-spacing-y-2 text-left text-sm">
                <thead className="text-xs uppercase tracking-[0.18em] text-amoura-muted">
                  <tr>
                    <th className="px-4 py-2">Room Code</th>
                    <th className="px-4 py-2">Host</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2">Members</th>
                    <th className="px-4 py-2">Shot</th>
                    <th className="px-4 py-2">Created</th>
                    <th className="px-4 py-2">Expires</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRooms.length > 0 ? (
                    filteredRooms.map((room) => (
                      <tr
                        key={room.id}
                        className="rounded-2xl bg-white/[0.035] text-amoura-cream"
                      >
                        <td className="rounded-l-2xl px-4 py-3.5 font-mono text-sm font-semibold tracking-wider text-amoura-pink">
                          {room.room_code}
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="font-medium text-amoura-cream">
                            {room.host_name || "Member"}
                          </p>
                          {room.host_email && (
                            <p className="text-xs text-amoura-muted">
                              {room.host_email}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <StatusBadge status={room.status} />
                        </td>

                        <td className="px-4 py-3.5 text-amoura-muted">
                          {room.members}
                        </td>

                        <td className="px-4 py-3.5 text-amoura-muted">
                          {room.current_shot}/{room.total_shots}
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="text-xs font-medium text-amoura-cream">
                            {formatRelativeTime(room.created_at)}
                          </p>
                          <p className="text-[11px] text-amoura-muted">
                            {formatDateTime(room.created_at)}
                          </p>
                        </td>

                        <td className="rounded-r-2xl px-4 py-3.5 text-xs text-amoura-muted">
                          {formatDateTime(room.expires_at)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7}>
                        <EmptyState
                          text={
                            normalizedQuery
                              ? "No rooms match your search."
                              : "No Dual Mode rooms have been created yet."
                          }
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </section>
    </main>
  )
}

function TabButton({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean
  onClick: () => void
  label: string
  count?: number
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${active
        ? "bg-amoura-red text-white shadow-[0_0_18px_rgba(194,31,58,0.4)]"
        : "border border-white/10 bg-white/[0.04] text-amoura-muted hover:border-amoura-red-soft/40 hover:text-amoura-cream"
        }`}
    >
      {label}
      {typeof count === "number" && (
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active
            ? "bg-white/20 text-white"
            : "bg-white/10 text-amoura-muted"
            }`}
        >
          {count}
        </span>
      )}
    </button>
  )
}

function UserActivityCard({
  title,
  eyebrow,
  icon: Icon,
  users,
  mode,
  emptyText,
}: {
  title: string
  eyebrow: string
  icon: React.ElementType
  users: AdminUserActivity[]
  mode: "signup" | "login"
  emptyText: string
}) {
  return (
    <div className="flex flex-col rounded-[1.75rem] border border-amoura-red-soft/20 bg-black/50 p-5 backdrop-blur-md">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amoura-red-soft">
            {eyebrow}
          </p>
          <h2 className="amoura-serif text-2xl text-amoura-cream sm:text-3xl">
            {title}
          </h2>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amoura-red-soft/20 bg-amoura-red/10 text-amoura-red-soft">
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {users.length > 0 ? (
        <div className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
          {users.map((user) => {
            const displayName =
              user.name?.trim() || user.email.split("@")[0] || "User"
            const primaryDate =
              mode === "login"
                ? user.last_sign_in_at || user.created_at
                : user.created_at
            const isNewToday = isWithinHours(user.created_at, 24)
            const isVerified = Boolean(user.email_confirmed_at)
            const provider = (user.provider || "email").toLowerCase()

            return (
              <div
                key={`${mode}-${user.id}`}
                className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-3 transition hover:border-amoura-red-soft/35 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar name={displayName} src={user.avatar_url} />

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-amoura-cream">
                        {displayName}
                      </p>

                      {isNewToday && (
                        <span className="inline-flex items-center gap-0.5 rounded-full border border-amoura-red-soft/35 bg-amoura-red/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amoura-pink">
                          <Sparkles className="h-2.5 w-2.5" />
                          New
                        </span>
                      )}
                    </div>

                    <p className="truncate text-xs text-amoura-muted">
                      {user.email}
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${provider === "google"
                          ? "border-sky-400/25 bg-sky-500/10 text-sky-200"
                          : "border-white/12 bg-white/[0.05] text-amoura-muted"
                          }`}
                      >
                        <Mail className="h-2.5 w-2.5" />
                        {provider}
                      </span>

                      {mode === "signup" && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${isVerified
                            ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
                            : "border-amber-400/25 bg-amber-500/10 text-amber-200"
                            }`}
                        >
                          {isVerified ? "Verified" : "Pending"}
                        </span>
                      )}

                      {mode === "login" && user.created_at && (
                        <span className="text-[10px] text-amoura-muted/80">
                          Joined {formatShortDateNoYear(user.created_at)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2 sm:shrink-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 sm:text-right">
                  <p className="text-xs font-semibold text-amoura-pink">
                    {formatRelativeTime(primaryDate)}
                  </p>
                  <p className="text-[11px] text-amoura-muted sm:mt-0.5">
                    {formatDateTime(primaryDate)}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState text={emptyText} />
      )}
    </div>
  )
}

function UserAvatar({ name, src }: { name: string; src: string | null }) {
  const [imgFailed, setImgFailed] = useState(false)
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "U"

  if (src && !imgFailed) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={src}
        alt={name}
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className="h-10 w-10 shrink-0 rounded-full border border-amoura-red-soft/30 object-cover"
      />
    )
  }

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-amoura-red-soft/30 bg-amoura-red/18 text-xs font-bold text-amoura-pink">
      {initials}
    </div>
  )
}

function AnimatedNumber({
  value,
  duration = 750,
  suffix = "",
}: {
  value: number
  duration?: number
  suffix?: string
}) {
  const [displayValue, setDisplayValue] = useState(0)
  const prevValueRef = useRef(0)

  useEffect(() => {
    const startValue = prevValueRef.current
    const endValue = Number.isFinite(value) ? value : 0
    if (startValue === endValue) {
      return
    }

    let rafId = 0
    const startTime = performance.now()

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      const next = Math.round(startValue + (endValue - startValue) * eased)
      setDisplayValue(next)

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        prevValueRef.current = endValue
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [value, duration])

  return (
    <>
      {displayValue.toLocaleString()}
      {suffix}
    </>
  )
}

function MetricCard({
  icon: Icon,
  label,
  value,
  subtext,
  footer,
  badgeLabel = "Live",
}: {
  icon: React.ElementType
  label: string
  value: number
  subtext: string
  footer: string
  badgeLabel?: string
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="relative isolate flex flex-col justify-between overflow-hidden rounded-[1.35rem] border border-amoura-red-soft/20 bg-black/50 p-3.5 backdrop-blur-md sm:rounded-[1.6rem] sm:p-5"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 -z-10 h-28 w-28 rounded-full sm:h-32 sm:w-32"
        style={{
          background:
            "radial-gradient(circle, rgba(194,31,58,0.22) 0%, transparent 72%)",
        }}
      />

      <div className="mb-3 flex items-center justify-between gap-1.5 sm:mb-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amoura-red-soft/25 bg-amoura-red/10 text-amoura-red-soft sm:h-11 sm:w-11 sm:rounded-2xl">
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>

        <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 sm:px-3 sm:py-1 sm:text-xs">
          {badgeLabel}
        </span>
      </div>

      <div>
        <p className="truncate text-xs font-medium text-amoura-muted sm:text-sm">
          {label}
        </p>

        <h2 className="amoura-serif mt-1 text-3xl leading-none text-amoura-cream sm:mt-1.5 sm:text-4xl lg:text-5xl">
          <AnimatedNumber value={value} />
        </h2>

        <p className="mt-1.5 truncate text-xs font-semibold text-amoura-red-soft sm:mt-2.5 sm:text-sm">
          {subtext}
        </p>
      </div>

      <p className="mt-2.5 truncate border-t border-white/10 pt-2 text-[10px] text-amoura-muted sm:mt-3 sm:pt-3 sm:text-xs">
        {footer}
      </p>
    </motion.article>
  )
}

function GraphCard({
  title,
  eyebrow,
  icon: Icon,
  data,
  maxValue,
  valueKey,
  valueLabel,
}: {
  title: string
  eyebrow: string
  icon: React.ElementType
  data: DailyStat[]
  maxValue: number
  valueKey: "users" | "dualRooms" | "completedRooms"
  valueLabel: string
}) {
  return (
    <div className="rounded-[1.75rem] border border-amoura-red-soft/20 bg-black/50 p-5 backdrop-blur-md">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amoura-red-soft">
            {eyebrow}
          </p>
          <h2 className="amoura-serif text-2xl text-amoura-cream sm:text-3xl">
            {title}
          </h2>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amoura-red-soft/20 bg-amoura-red/10 text-amoura-red-soft">
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {data.length > 0 ? (
        <div className="flex h-56 items-end gap-2.5 rounded-[1.4rem] border border-white/10 bg-white/[0.025] p-3.5 sm:h-64 sm:gap-3 sm:p-4">
          {data.map((item, idx) => {
            const value = item[valueKey] ?? 0
            const height = Math.max(8, (value / maxValue) * 100)

            return (
              <div
                key={`${item.date}-${valueKey}`}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <div className="flex min-h-6 items-center text-xs font-semibold text-amoura-cream">
                  <AnimatedNumber value={value} duration={600} />
                </div>

                <div className="flex h-full w-full items-end">
                  <motion.div
                    initial={{ height: "0%" }}
                    animate={{ height: `${height}%` }}
                    transition={{
                      duration: 0.65,
                      delay: idx * 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="w-full rounded-t-xl border border-amoura-red-soft/30 bg-gradient-to-t from-amoura-red-deep via-amoura-red to-amoura-red-soft shadow-[0_0_22px_rgba(194,31,58,0.25)]"
                    title={`${value} ${valueLabel}`}
                  />
                </div>

                <p className="whitespace-nowrap text-[9px] text-amoura-muted sm:text-[10px]">
                  {formatChartDate(item.date)}
                </p>
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState text="No graph data available yet." />
      )}
    </div>
  )
}

function ProgressStat({
  label,
  value,
  percent,
}: {
  label: string
  value: number
  percent: number
}) {
  const clampedPercent = Math.min(100, Math.max(0, percent))
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-amoura-cream">{label}</p>
        <p className="text-sm font-semibold text-amoura-red-soft">
          <AnimatedNumber value={value} />
        </p>
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
        <motion.div
          initial={{ width: "0%" }}
          animate={{ width: `${clampedPercent}%` }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full bg-gradient-to-r from-amoura-red-deep via-amoura-red to-amoura-red-soft"
        />
      </div>

      <p className="mt-2 text-xs text-amoura-muted">
        <AnimatedNumber value={percent} suffix="%" /> of total
      </p>
    </div>
  )
}

function SmallMetric({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: string | number
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.035] px-3 py-3 sm:gap-3 sm:px-4 sm:py-3.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amoura-red/10 text-amoura-red-soft sm:h-10 sm:w-10">
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>

      <div className="min-w-0">
        <p className="truncate text-[11px] text-amoura-muted sm:text-xs">
          {label}
        </p>
        <p className="text-sm font-semibold text-amoura-cream sm:text-base">
          {typeof value === "number" ? <AnimatedNumber value={value} /> : value}
        </p>
      </div>
    </div>
  )
}

function DailySummaryRow({ item }: { item: DailyStat }) {
  return (
    <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div>
        <p className="font-semibold text-amoura-cream">
          {formatShortDate(item.date)}
        </p>
        <p className="mt-1 text-xs text-amoura-muted">
          {item.users} users · {item.dualRooms} dual rooms ·{" "}
          {item.completedRooms} completed
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <MiniPill label="Users" value={item.users} />
        <MiniPill label="Rooms" value={item.dualRooms} />
        <MiniPill label="Done" value={item.completedRooms} />
      </div>
    </div>
  )
}

function MiniPill({ label, value }: { label: string; value: number }) {
  return (
    <span className="rounded-full border border-amoura-red-soft/20 bg-amoura-red/10 px-3 py-1 text-xs text-amoura-pink">
      {label}: {value}
    </span>
  )
}

function StatusBadge({ status }: { status: string }) {
  const completedStatuses = ["completed"]
  const goodStatuses = ["ready", "partner_joined"]
  const activeStatuses = ["waiting", "countdown", "capturing", "between_shots"]
  const badStatuses = ["expired", "cancelled"]

  const className = completedStatuses.includes(status)
    ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-300"
    : goodStatuses.includes(status)
      ? "border-sky-400/20 bg-sky-500/10 text-sky-300"
      : activeStatuses.includes(status)
        ? "border-amoura-red-soft/25 bg-amoura-red/10 text-amoura-pink"
        : badStatuses.includes(status)
          ? "border-amber-400/20 bg-amber-500/10 text-amber-200"
          : "border-white/10 bg-white/[0.035] text-amoura-muted"

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${className}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-8 text-center text-sm text-amoura-muted">
      {text}
    </div>
  )
}

function normalizeDailyStats(items: DailyStat[]) {
  return items.map((item) => ({
    ...item,
    users: item.users ?? 0,
    dualRooms: item.dualRooms ?? item.dualrooms ?? 0,
    completedRooms: item.completedRooms ?? item.completedrooms ?? 0,
  }))
}

function calculateCompletionRate(completed: number, total: number) {
  if (!total) return 0
  return Math.round((completed / total) * 100)
}

function isWithinHours(value: string | null, hours: number) {
  if (!value) return false
  const diffMs = Date.now() - new Date(value).getTime()
  return diffMs >= 0 && diffMs <= hours * 60 * 60 * 1000
}

function formatRelativeTime(value: string | null) {
  if (!value) return "Never"
  const diffSeconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000)
  if (diffSeconds < 60) return "Just now"
  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes}m ago`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return "Yesterday"
  if (diffDays < 30) return `${diffDays}d ago`
  return formatShortDateNoYear(value)
}

function formatDateTime(value: string | null) {
  if (!value) return "—"

  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value))
}

function formatTimeOnly(value: Date) {
  return new Intl.DateTimeFormat("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(value)
}

function formatShortDate(value: string) {
  if (!value) return "—"

  return new Intl.DateTimeFormat("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(value))
}

function formatShortDateNoYear(value: string) {
  if (!value) return "—"

  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
  }).format(new Date(value))
}

function formatChartDate(value: string) {
  if (!value) return "—"

  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
  }).format(new Date(value))
}
