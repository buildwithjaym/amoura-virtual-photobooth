"use client"

import React, { memo, useEffect, useId, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion"
import {
  ArrowRight,
  Camera,
  Check,
  ChevronRight,
  Download,
  Heart,
  Menu,
  Plus,
  Sparkles,
  Timer,
  Users,
  X,
} from "lucide-react"
import { BOOTH_FILTERS } from "@/lib/booth/filters"
import { InstallAppPrompt } from "@/components/pwa/InstallAppPrompt"

const BRAND_NAME = "AmoreFrame"
const DEVELOPER_NAME = "Jaymar H. Maruji"
const DEVELOPER_URL = "https://jaymmaruji.online"
const START_SINGLE_HREF = "/create-account?next=/booth/single"
const START_DUAL_HREF = "/create-account?next=/booth/dual"
const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amoura-red-soft/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030303]"

const NAV_ITEMS = [
  { label: "Dual Mode", href: "#dual-mode" },
  { label: "Filters", href: "#filters" },
  { label: "How it works", href: "#how" },
  { label: "FAQ", href: "#faq" },
]

const COMPARISON_ROWS = [
  {
    before: "Blurry video call screenshots with messy menus",
    after: "66 strip & card designs (217 layouts) ready to print",
  },
  {
    before: "Two separate selfies that never match",
    after: "One synced countdown so both sides hit the pose together",
  },
  {
    before: "Flat phone camera look",
    after: "12 real-time booth filters you preview before every snap",
  },
  {
    before: "Forgotten in your camera roll",
    after: "Auto-sequence shutter sound, printer animation, and instant share",
  },
]

const FEATURED_FILTER_IDS = [
  "original",
  "warm",
  "dreamy",
  "velvet",
  "golden",
  "film",
]

const STEPS = [
  {
    number: "01",
    icon: Camera,
    title: "Pick your shot count",
    text: "Choose 1, 2, 3, or 4 frames and turn on your favorite live filter before you snap.",
  },
  {
    number: "02",
    icon: Timer,
    title: "Pose on the countdown",
    text: "Go solo or invite your partner with one link for a synced countdown together.",
  },
  {
    number: "03",
    icon: Download,
    title: "Watch it print and save",
    text: "Choose a strip design, watch it slide out of the slot, and share in one tap.",
  },
]

const DUAL_STEPS = [
  { label: "Create a room" },
  { label: "Share one link" },
  { label: "Snap together" },
]

const MOMENTS = [
  "New Year 2027",
  "Date nights",
  "Long distance",
  "Housemate vibes",
  "Collectible cards",
  "Best friends",
]

const FAQS = [
  {
    q: "What is AmoreFrame?",
    a: "AmoreFrame is a free romantic virtual photobooth built for couples, best friends, and solo moments. Choose 1 to 4 shots, preview 12 live filters, and save a crisp 2×6 photostrip or collectible card from 66 designs (217 layouts).",
  },
  {
    q: "Who created AmoreFrame?",
    a: "AmoreFrame was founded and developed by Jaymar Maruji (jaymmaruji.online) to give couples and friends a fast, private, and joyful photobooth right in the browser.",
  },
  {
    q: "How does Dual Mode work?",
    a: "Open a private 15-minute room and send the link to your partner. Once both cameras are ready, you share one live countdown and pose side by side from different places.",
  },
  {
    q: "How many photos can I take?",
    a: "Choose 1, 2, 3, or 4 shots per session. Every strip and card layout automatically adjusts to match the exact number of photos you picked.",
  },
  {
    q: "Are my photos saved on a server?",
    a: "No. AmoreFrame is privacy-first. Your final photos are processed and downloaded right on your device without being stored on our servers.",
  },
  {
    q: "Do I need to download an app?",
    a: "No app store download is required. AmoreFrame runs right in your browser on mobile or desktop and can be installed as an offline-ready PWA straight to your home screen.",
  },
]

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.a,
    },
  })),
}

const FADE_UP: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
}

const COUNTDOWN_STEPS = ["3", "2", "1"]

export default function HomePage() {
  const [isNavOpen, setIsNavOpen] = useState(false)

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main-content"
        className={`sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-amoura-red focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white ${FOCUS_RING}`}
      >
        Skip to content
      </a>

      <main
        id="main-content"
        tabIndex={-1}
        className="amoura-page min-h-screen overflow-x-hidden pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] outline-none"
      >
        <Header open={isNavOpen} setOpen={setIsNavOpen} />

        {/* 1. Hero: Cinema Spotlight */}
        <section
          className="relative overflow-hidden pt-24 sm:pt-28"
          aria-labelledby="hero-title"
        >
          <BackgroundGlow />

          <div className="amoura-container relative grid items-center gap-10 pb-14 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:pb-16">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={FADE_UP}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="relative z-10 max-w-[620px]"
            >
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-amoura-red/15 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-amoura-pink">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Original Virtual Photobooth
              </div>

              <h1
                id="hero-title"
                className="amoura-serif text-balance text-[2.6rem] leading-[1.02] tracking-[-0.03em] text-amoura-cream sm:text-[3.7rem] lg:text-[4.25rem]"
              >
                Every date night deserves a{" "}
                <span className="amoura-script text-amoura-red-soft">
                  photostrip.
                </span>
              </h1>

              <p className="mt-5 max-w-lg text-pretty text-base leading-7 text-amoura-muted sm:text-lg sm:leading-8">
                Step inside a darkroom made for two. Snap solo or join someone
                miles away on a live synced countdown, then watch your strip
                print out in seconds.
              </p>

              {/* Cinema metadata row */}
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-amoura-muted">
                <span className="rounded bg-amoura-red/20 px-2 py-0.5 text-[10px] font-bold text-amoura-pink">
                  2027
                </span>
                <span className="text-amoura-cream/90">66 Designs</span>
                <span aria-hidden="true" className="text-amoura-red-soft/60">
                  •
                </span>
                <span>217 Layouts</span>
                <span aria-hidden="true" className="text-amoura-red-soft/60">
                  •
                </span>
                <span>12 Live Filters</span>
                <span aria-hidden="true" className="text-amoura-red-soft/60">
                  •
                </span>
                <span>Offline Ready</span>
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={START_SINGLE_HREF}
                  className={`amoura-btn-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold sm:text-base ${FOCUS_RING}`}
                >
                  Open the booth
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href={START_DUAL_HREF}
                  className={`amoura-btn-secondary inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold sm:text-base ${FOCUS_RING}`}
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  Start Dual Mode
                </Link>
              </div>
            </motion.div>

            <HeroVisual />
          </div>
        </section>

        {/* 2. Dual Mode: Real People Split-Screen Showcase */}
        <section
          id="dual-mode"
          className="relative scroll-mt-24 py-12 sm:py-20"
        >
          <div className="amoura-container relative">
            <div className="overflow-hidden rounded-[2rem] bg-[radial-gradient(circle_at_top_left,rgba(194,31,58,0.22),rgba(10,3,5,0.92)_62%)] p-5 shadow-[0_32px_90px_rgba(0,0,0,0.55)] ring-1 ring-white/10 sm:p-8 lg:p-10">
              <div className="grid items-center gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-10">
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: "some" }}
                  variants={FADE_UP}
                  transition={{ duration: 0.4 }}
                >
                  <div className="inline-flex items-center gap-2 rounded-full bg-amoura-red/20 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-amoura-pink">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amoura-red-soft" />
                    Dual Mode
                  </div>

                  <h2 className="amoura-serif mt-4 text-balance text-3xl leading-[1.06] text-amoura-cream sm:text-4xl lg:text-5xl">
                    Two cities. One heart. Same frame.
                  </h2>

                  <p className="mt-4 max-w-md text-pretty text-sm leading-6 text-amoura-muted sm:text-base sm:leading-7">
                    Forget awkward video call screenshots. Send one private room
                    link, match your pose together on the same countdown, and
                    keep a strip that feels like you never left the couch.
                  </p>

                  <div className="mt-6 grid grid-cols-3 gap-4 border-t border-white/10 pt-5">
                    {DUAL_STEPS.map((step, index) => (
                      <div key={step.label}>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amoura-red-soft">
                          0{index + 1}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-amoura-cream sm:text-sm">
                          {step.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  <Link
                    href={START_DUAL_HREF}
                    className={`amoura-btn-primary mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 py-3 text-sm font-semibold sm:text-base ${FOCUS_RING}`}
                  >
                    Create a Dual room
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </motion.div>

                <DualModePreview />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Cinema Contrast: Why AmoreFrame (borderless editorial table) */}
        <section
          aria-labelledby="contrast-title"
          className="amoura-container py-14 sm:py-20"
        >
          <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: "some" }}
              variants={FADE_UP}
              transition={{ duration: 0.4 }}
            >
              <p className="text-xs font-bold uppercase tracking-[0.32em] text-amoura-red-soft">
                Why switch
              </p>
              <h2
                id="contrast-title"
                className="amoura-serif mt-3 text-balance text-3xl leading-[1.08] text-amoura-cream sm:text-5xl"
              >
                Skip the screenshot. Keep the memory.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-amoura-muted sm:text-base sm:leading-7">
                A regular phone selfie disappears in your gallery. A booth
                session turns five minutes together into something you save,
                print, and send back.
              </p>
            </motion.div>

            <div className="divide-y divide-white/10 border-y border-white/10">
              {COMPARISON_ROWS.map((row, index) => (
                <motion.div
                  key={row.after}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: "some" }}
                  variants={FADE_UP}
                  transition={{ duration: 0.35, delay: index * 0.05 }}
                  className="grid gap-2 py-4 sm:grid-cols-2 sm:gap-6 sm:py-5"
                >
                  <p className="text-sm text-amoura-muted/75 line-through decoration-amoura-red-soft/45">
                    {row.before}
                  </p>
                  <p className="flex items-start gap-2.5 text-sm font-medium text-amoura-cream sm:text-[15px]">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-amoura-red-soft"
                      aria-hidden="true"
                    />
                    <span>{row.after}</span>
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Interactive Live Filter Moods */}
        <LiveFilterSection />

        {/* 5. How it works (minimal hairline timeline) */}
        <section
          id="how"
          className="amoura-container scroll-mt-24 py-14 sm:py-20"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.32em] text-amoura-red-soft">
              How it works
            </p>
            <h2 className="amoura-serif mt-3 text-balance text-3xl text-amoura-cream sm:text-5xl">
              From tap to print in about a minute.
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3 md:gap-10">
            {STEPS.map((step, index) => (
              <motion.article
                key={step.number}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: "some" }}
                variants={FADE_UP}
                transition={{ duration: 0.38, delay: index * 0.06 }}
                className="border-t border-amoura-red-soft/30 pt-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold tracking-[0.18em] text-amoura-red-soft">
                    {step.number}
                  </span>
                  <step.icon
                    className="h-5 w-5 text-amoura-pink/80"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-4 text-xl font-semibold text-amoura-cream">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-amoura-muted sm:text-[15px]">
                  {step.text}
                </p>
              </motion.article>
            ))}
          </div>
        </section>

        {/* 6. Built for Every Moment (clean horizontal typographic band) */}
        <section
          aria-label="Moments made for AmoreFrame"
          className="border-y border-white/10 bg-white/[0.02] py-10 sm:py-12"
        >
          <div className="amoura-container">
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.3em] text-amoura-muted">
              Made for every moment worth keeping
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:gap-x-12">
              {MOMENTS.map((moment) => (
                <span
                  key={moment}
                  className="inline-flex items-center gap-2.5 text-base font-medium text-amoura-cream/90 sm:text-lg"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-amoura-red-soft"
                    aria-hidden="true"
                  />
                  {moment}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 7. FAQ */}
        <section
          id="faq"
          className="amoura-container scroll-mt-24 py-14 sm:py-20"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.32em] text-amoura-red-soft">
              FAQ
            </p>
            <h2 className="amoura-serif mt-3 text-balance text-3xl text-amoura-cream sm:text-5xl">
              Quick answers.
            </h2>
          </div>

          <div className="mx-auto mt-10 max-w-3xl divide-y divide-white/10 border-y border-white/10">
            {FAQS.map((faq, index) => (
              <FaqItem
                key={faq.q}
                question={faq.q}
                answer={faq.a}
                defaultOpen={index === 0}
              />
            ))}
          </div>
        </section>

        {/* 8. Closing Cinema CTA */}
        <section className="amoura-container pb-24 pt-4 sm:pt-8">
          <div className="relative overflow-hidden rounded-[2.25rem] bg-[radial-gradient(circle_at_50%_0%,rgba(194,31,58,0.45),rgba(18,5,8,0.92)_58%,#060203_100%)] px-6 py-14 text-center shadow-[0_0_90px_rgba(194,31,58,0.22)] ring-1 ring-amoura-red-soft/25 sm:p-16">
            <div className="relative mx-auto max-w-2xl">
              <Heart
                className="mx-auto mb-5 h-9 w-9 fill-amoura-red-soft text-amoura-red-soft"
                aria-hidden="true"
              />
              <h2 className="amoura-serif text-balance text-3xl leading-tight text-amoura-cream sm:text-5xl">
                Ready for your next favorite photo?
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-pretty text-sm leading-6 text-amoura-muted sm:text-base sm:leading-7">
                Open the booth in your browser, pick your shots, and save a
                memory worth printing.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href={START_SINGLE_HREF}
                  className={`amoura-btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold sm:w-auto sm:text-base ${FOCUS_RING}`}
                >
                  Start a strip
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href={START_DUAL_HREF}
                  className={`amoura-btn-secondary inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold sm:w-auto sm:text-base ${FOCUS_RING}`}
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  Invite a partner
                </Link>
              </div>
            </div>
          </div>
        </section>

        <Footer />
        <MobileBoothBar hidden={isNavOpen} />
        <InstallAppPrompt />
      </main>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }}
      />
    </MotionConfig>
  )
}

const LiveFilterSection = memo(() => {
  const filters = useMemo(
    () => BOOTH_FILTERS.filter((f) => FEATURED_FILTER_IDS.includes(f.id)),
    []
  )
  const [selectedId, setSelectedId] = useState(filters[0]?.id ?? "original")
  const activeFilter =
    filters.find((f) => f.id === selectedId) ?? filters[0]

  return (
    <section
      id="filters"
      className="amoura-container scroll-mt-24 py-14 sm:py-20"
    >
      <div className="grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: "some" }}
          variants={FADE_UP}
          transition={{ duration: 0.4 }}
          className="order-2 lg:order-1"
        >
          <p className="text-xs font-bold uppercase tracking-[0.32em] text-amoura-red-soft">
            Live camera filters
          </p>
          <h2 className="amoura-serif mt-3 text-balance text-3xl leading-[1.08] text-amoura-cream sm:text-5xl">
            See the mood before you snap.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-amoura-muted sm:text-base sm:leading-7">
            Switch between 12 real-time booth filters during capture or adjust
            your look right before printing. Tap a mood below to preview.
          </p>

          <div
            className="mt-6 flex flex-wrap gap-2.5"
            role="tablist"
            aria-label="Preview booth filter"
          >
            {filters.map((filter) => {
              const active = filter.id === selectedId
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(filter.id)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${FOCUS_RING} ${active
                    ? "bg-amoura-red text-white shadow-[0_0_24px_rgba(194,31,58,0.45)]"
                    : "bg-white/[0.06] text-amoura-muted hover:bg-white/[0.1] hover:text-amoura-cream"
                    }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-white/30"
                    style={{ background: filter.swatch }}
                    aria-hidden="true"
                  />
                  {filter.name}
                </button>
              )
            })}
          </div>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: "some" }}
          variants={FADE_UP}
          transition={{ duration: 0.45 }}
          className="order-1 lg:order-2"
        >
          <div className="relative mx-auto aspect-[4/3] w-full max-w-[540px] overflow-hidden rounded-[1.75rem] bg-[#120508] shadow-[0_28px_80px_rgba(0,0,0,0.65)] ring-1 ring-white/10">
            <Image
              src="/images/dual-partner-left.jpg"
              alt={`Live preview with ${activeFilter.name} filter`}
              fill
              sizes="(min-width: 1024px) 540px, 94vw"
              className="object-cover object-center transition-[filter] duration-300"
              style={{ filter: activeFilter.cssFilter }}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15" />

            <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-amoura-cream backdrop-blur-md">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: activeFilter.swatch }}
                  aria-hidden="true"
                />
                {activeFilter.name}
              </span>
              <span className="rounded-full bg-black/65 px-3 py-1 text-[11px] font-medium text-amoura-muted backdrop-blur-md">
                {activeFilter.subtitle}
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
})

LiveFilterSection.displayName = "LiveFilterSection"

const Header = memo(
  ({ open, setOpen }: { open: boolean; setOpen: (open: boolean) => void }) => {
    useEffect(() => {
      if (!open) return

      const previousOverflow = document.body.style.overflow
      document.body.style.overflow = "hidden"

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") setOpen(false)
      }

      window.addEventListener("keydown", handleKeyDown)
      return () => {
        document.body.style.overflow = previousOverflow
        window.removeEventListener("keydown", handleKeyDown)
      }
    }, [open, setOpen])

    useEffect(() => {
      const desktop = window.matchMedia("(min-width: 1024px)")
      const handleChange = () => {
        if (desktop.matches) setOpen(false)
      }
      desktop.addEventListener("change", handleChange)
      return () => desktop.removeEventListener("change", handleChange)
    }, [setOpen])

    return (
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-black/75 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur-xl">
        <nav className="amoura-container flex h-16 items-center justify-between gap-3 sm:h-20">
          <Link
            href="/"
            aria-label="AmoreFrame home"
            className={`group flex shrink-0 items-center ${FOCUS_RING}`}
          >
            <Image
              src="/images/amoreframe-wordmark.png"
              alt="AmoreFrame"
              width={1544}
              height={258}
              priority
              className="h-7 w-auto transition-opacity group-hover:opacity-90 sm:h-8"
            />
          </Link>

          <div className="hidden items-center gap-7 text-sm font-medium text-amoura-muted lg:flex">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-11 items-center transition-colors hover:text-amoura-cream ${FOCUS_RING}`}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="hidden items-center gap-4 lg:flex">
            <Link
              href="/login"
              className={`inline-flex min-h-11 items-center text-sm font-medium text-amoura-muted transition-colors hover:text-amoura-cream ${FOCUS_RING}`}
            >
              Sign in
            </Link>
            <Link
              href={START_SINGLE_HREF}
              className={`amoura-btn-primary inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold ${FOCUS_RING}`}
            >
              Start a strip
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen(!open)}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.06] text-amoura-cream lg:hidden ${FOCUS_RING}`}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </nav>

        <AnimatePresence>
          {open && (
            <>
              <motion.button
                type="button"
                aria-label="Close menu"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
                className="fixed inset-0 top-16 cursor-default bg-black/70 backdrop-blur-sm sm:top-20 lg:hidden"
              />

              <motion.div
                id="mobile-menu"
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-x-0 top-full border-t border-white/5 bg-[#070203]/95 px-6 pb-6 pt-3 shadow-2xl lg:hidden"
              >
                <div className="mx-auto flex max-w-md flex-col">
                  {NAV_ITEMS.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex min-h-12 items-center justify-between border-b border-white/5 text-base font-medium text-amoura-muted transition-colors hover:text-amoura-cream"
                    >
                      {item.label}
                      <ChevronRight
                        className="h-4 w-4 opacity-60"
                        aria-hidden="true"
                      />
                    </a>
                  ))}

                  <div className="mt-4 grid gap-2.5">
                    <Link
                      href={START_SINGLE_HREF}
                      onClick={() => setOpen(false)}
                      className="amoura-btn-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold"
                    >
                      Start a strip
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center rounded-full bg-white/[0.06] px-5 text-sm font-medium text-amoura-cream"
                    >
                      Sign in
                    </Link>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </header>
    )
  }
)

Header.displayName = "Header"

const HeroVisual = memo(() => (
  <motion.div
    initial={{ opacity: 0, scale: 0.96, y: 16 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    transition={{ duration: 0.65, ease: "easeOut", delay: 0.08 }}
    className="relative mx-auto w-full max-w-[580px]"
  >
    <div className="pointer-events-none absolute inset-10 rounded-full bg-amoura-red/28 blur-[95px]" />

    <motion.div
      animate={{ y: [0, -7, 0] }}
      transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
      className="relative"
    >
      <Image
        src="/images/amoreframe-hero.png"
        alt="AmoreFrame romantic photostrips"
        width={900}
        height={600}
        priority
        sizes="(min-width: 1024px) 560px, (min-width: 640px) 80vw, 94vw"
        className="relative z-10 h-auto w-full object-contain drop-shadow-[0_0_55px_rgba(194,31,58,0.32)]"
      />
    </motion.div>
  </motion.div>
))

HeroVisual.displayName = "HeroVisual"

const DualModePreview = memo(() => {
  const reduceMotion = useReducedMotion()
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (reduceMotion) return
    const timer = window.setInterval(() => {
      setTick((prev) => (prev + 1) % COUNTDOWN_STEPS.length)
    }, 1200)
    return () => window.clearInterval(timer)
  }, [reduceMotion])

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.4 }}
      className="relative"
    >
      <div className="overflow-hidden rounded-[1.5rem] bg-[#050102] shadow-[0_32px_90px_rgba(0,0,0,0.7)] ring-1 ring-white/10">
        {/* Top live session bar */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-black/60 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amoura-red-soft" />
            <p className="text-xs font-semibold text-amoura-cream">
              Live Dual Room
            </p>
          </div>
          <span className="rounded-full bg-amoura-red/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amoura-pink">
            7K2-LOVE
          </span>
        </div>

        {/* Seamless couple split-screen (fingertips & thumbs meet at exact center seam) */}
        <div className="relative grid grid-cols-2 overflow-hidden">
          <div className="relative aspect-[4/5] overflow-hidden bg-[#140508]">
            <Image
              src="/images/dual-partner-left.jpg"
              alt="Smiling partner making a left half-heart on video"
              fill
              sizes="(min-width: 1024px) 320px, 46vw"
              className="object-cover object-[88%_50%]"
              style={{ transform: "scale(1.13) translateX(6.5%)" }}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/15" />
            <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-amoura-cream backdrop-blur-sm">
              You · Manila
            </span>
          </div>

          <div className="relative aspect-[4/5] overflow-hidden bg-[#140508]">
            <Image
              src="/images/dual-partner-right.jpg"
              alt="Smiling partner making a right half-heart on video"
              fill
              sizes="(min-width: 1024px) 320px, 46vw"
              className="object-cover object-[12%_52%]"
              style={{ transform: "scale(1.15) translate(-6.5%, -1.5%)" }}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/15" />
            <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-amoura-cream backdrop-blur-sm">
              Partner · Tokyo
            </span>
          </div>

          {/* Center synced countdown badge */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center justify-center sm:bottom-5">
            <motion.div
              key={tick}
              initial={{ scale: 1.18, opacity: 0.55 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.22 }}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-black/75 shadow-[0_0_28px_rgba(194,31,58,0.65)] ring-1 ring-white/30 backdrop-blur-md sm:h-14 sm:w-14"
            >
              <span className="amoura-serif text-3xl leading-none text-white sm:text-4xl">
                {COUNTDOWN_STEPS[tick]}
              </span>
            </motion.div>
            <span className="mt-1.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-amoura-pink backdrop-blur-sm">
              Synced Shutter
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  )
})

DualModePreview.displayName = "DualModePreview"

const FaqItem = memo(
  ({
    question,
    answer,
    defaultOpen = false,
  }: {
    question: string
    answer: string
    defaultOpen?: boolean
  }) => {
    const [open, setOpen] = useState(defaultOpen)
    const panelId = useId()

    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls={`${panelId}-panel`}
          className={`flex w-full items-center justify-between gap-4 py-5 text-left text-base font-semibold text-amoura-cream transition-colors hover:text-amoura-pink sm:text-lg ${FOCUS_RING}`}
        >
          <span>{question}</span>
          <Plus
            className={`h-5 w-5 shrink-0 text-amoura-red-soft transition-transform duration-150 ${open ? "rotate-45" : ""
              }`}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id={`${panelId}-panel`}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <p className="pb-5 text-sm leading-6 text-amoura-muted sm:text-base sm:leading-7">
                {answer}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }
)

FaqItem.displayName = "FaqItem"

const BackgroundGlow = memo(() => (
  <div
    className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    aria-hidden="true"
  >
    <div
      className="absolute right-[-16%] top-[8%] h-[580px] w-[580px] rounded-full"
      style={{
        background:
          "radial-gradient(circle, rgba(194,31,58,0.28) 0%, rgba(194,31,58,0.08) 45%, transparent 72%)",
      }}
    />
    <div
      className="absolute left-[-16%] top-[32%] h-[380px] w-[380px] rounded-full"
      style={{
        background:
          "radial-gradient(circle, rgba(112,16,31,0.3) 0%, rgba(112,16,31,0.08) 48%, transparent 72%)",
      }}
    />
  </div>
))

BackgroundGlow.displayName = "BackgroundGlow"

const MobileBoothBar = memo(({ hidden }: { hidden: boolean }) => {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const handleScroll = () => setVisible(window.scrollY > 560)
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  if (hidden) return null

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-x-0 bottom-0 z-40 lg:hidden"
          style={{
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
            paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
            paddingRight: "max(0.75rem, env(safe-area-inset-right))",
          }}
        >
          <div className="mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-[#0b0305]/95 p-2 pl-4 shadow-[0_18px_50px_rgba(0,0,0,0.65)] ring-1 ring-amoura-red-soft/25 backdrop-blur-xl">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-amoura-cream">
                Ready for your strip?
              </p>
              <p className="text-[11px] text-amoura-muted">
                1 to 4 shots in a minute
              </p>
            </div>

            <Link
              href={START_SINGLE_HREF}
              className={`amoura-btn-primary inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold ${FOCUS_RING}`}
            >
              Start
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
})

MobileBoothBar.displayName = "MobileBoothBar"

const Footer = memo(() => (
  <footer className="border-t border-white/5 pb-28 pt-10 lg:pb-10">
    <div className="amoura-container flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
      <Link
        href="/"
        aria-label="AmoreFrame home"
        className={`inline-flex shrink-0 items-center ${FOCUS_RING}`}
      >
        <Image
          src="/images/amoreframe-wordmark.png"
          alt="AmoreFrame"
          width={1544}
          height={258}
          className="h-7 w-auto transition-opacity hover:opacity-90"
        />
      </Link>

      <div className="flex flex-wrap items-center gap-5 text-sm text-amoura-muted">
        <a href="#dual-mode" className="transition hover:text-amoura-cream">
          Dual Mode
        </a>
        <a href="#filters" className="transition hover:text-amoura-cream">
          Filters
        </a>
        <a href="#how" className="transition hover:text-amoura-cream">
          How it works
        </a>
        <a href="#faq" className="transition hover:text-amoura-cream">
          FAQ
        </a>
        <Link href="/login" className="transition hover:text-amoura-cream">
          Sign in
        </Link>
      </div>

      <p className="text-xs text-amoura-muted/85">
        © 2027 {BRAND_NAME}. Founded &amp; developed by{" "}
        <a
          href={DEVELOPER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`font-semibold text-amoura-pink underline decoration-amoura-red-soft/50 underline-offset-4 transition hover:text-amoura-cream hover:decoration-amoura-cream ${FOCUS_RING}`}
        >
          {DEVELOPER_NAME}
        </a>
        .
      </p>
    </div>
  </footer>
))

Footer.displayName = "Footer"
