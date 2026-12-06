"use client"

import React, { memo, useEffect, useId, useState } from "react"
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
  Image as ImageIcon,
  Menu,
  Palette,
  Play,
  Plus,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  Users,
  Wand2,
  X,
} from "lucide-react"

const BRAND_NAME = "AmoreFrame"
const START_SINGLE_HREF = "/create-account?next=/booth/single"
const START_DUAL_HREF = "/create-account?next=/booth/dual"
const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amoura-red-soft/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030303]"

const NAV_ITEMS = [
  { label: "Why", href: "#why" },
  { label: "How it works", href: "#how" },
  { label: "Dual Mode", href: "#dual-mode" },
  { label: "Themes", href: "#themes" },
  { label: "FAQ", href: "#faq" },
]

const THEMES = [
  {
    name: "Noir Date",
    tag: "Date night",
    text: "Cinematic black-and-red frames for slow date nights and dramatic poses.",
    glow: "from-amoura-red/35 via-black to-black",
    frame: "border-amoura-red-soft/45 bg-black/70",
    photo: "bg-gradient-to-br from-white/25 to-white/5",
    label: "text-amoura-red-soft",
  },
  {
    name: "Soft Romance",
    tag: "Soft & sweet",
    text: "Warm pink glow, gentle frames, and a softer look for sweet couple moments.",
    glow: "from-amoura-pink/35 via-[#2a0b12] to-black",
    frame: "border-amoura-pink/45 bg-[#220b10]/80",
    photo: "bg-gradient-to-br from-amoura-pink/40 to-amoura-cream/10",
    label: "text-amoura-pink",
  },
  {
    name: "Vintage Film",
    tag: "Nostalgic",
    text: "Nostalgic grain and timeless framing for photos that feel kept for years.",
    glow: "from-[#c8a27a]/25 via-[#181008] to-black",
    frame: "border-[#c8a27a]/40 bg-[#161008]/85",
    photo: "bg-gradient-to-br from-[#e8d3b8]/35 to-[#7a5a3a]/15",
    label: "text-[#e8d3b8]",
  },
  {
    name: "Barkada Fun",
    tag: "With friends",
    text: "Playful layouts for friends, birthdays, graduations, and chaotic group poses.",
    glow: "from-amoura-red/30 via-[#1a0710] to-[#2a0b12]",
    frame: "border-amoura-red-soft/45 bg-[#1a070b]/85",
    photo: "bg-gradient-to-br from-amoura-red-soft/35 to-amoura-pink/15",
    label: "text-amoura-pink",
  },
]

type Theme = (typeof THEMES)[number]

const THEME_PERKS = [
  {
    icon: Wand2,
    label: "Real-time filters",
    note: "See the look before you shoot",
  },
  {
    icon: Sparkles,
    label: "Emoji props",
    note: "Hearts, glasses, sparkles & more",
  },
  {
    icon: Camera,
    label: "1–4 shots",
    note: "Pick the strip length you want",
  },
  {
    icon: ImageIcon,
    label: "Strip designs",
    note: "Polished frames, ready to share",
  },
]

const REASONS = [
  {
    icon: Heart,
    title: "Built for romance, not just selfies",
    text: "Themes, countdowns, and little props turn a quick photo into a moment you and your person actually look forward to.",
  },
  {
    icon: Camera,
    title: "Feels like a real booth",
    text: "Choose a mood, get ready, pose through the countdown, and watch your strip come together — no editing skills needed.",
  },
  {
    icon: Users,
    title: "Close the distance",
    text: "Dual Mode puts you in the same booth session, even in different cities. One shared countdown, one combined strip.",
  },
  {
    icon: Download,
    title: "Keep it forever",
    text: "Download a high-quality strip that looks good on your phone, in a chat, printed on your wall, or saved just for you.",
  },
]

const STEPS = [
  {
    number: "01",
    icon: Palette,
    title: "Choose your mood",
    text: "Pick a theme and strip design that fits the moment — noir, soft romance, vintage, or playful.",
  },
  {
    number: "02",
    icon: Timer,
    title: "Follow the countdown",
    text: "A real booth-style countdown gives you a few seconds to pose, laugh, and reset for the next shot.",
  },
  {
    number: "03",
    icon: Users,
    title: "Capture solo or together",
    text: "Use Single Mode for yourself, or Dual Mode to share the booth with someone in another place.",
  },
  {
    number: "04",
    icon: Download,
    title: "Keep and share your strip",
    text: "Download a polished photostrip that’s ready for your camera roll, group chat, or print.",
  },
]

const DUAL_STEPS = [
  {
    title: "Create a room",
    text: "Open a shared booth in one tap.",
  },
  {
    title: "Send the code",
    text: "Your person joins from their own phone.",
  },
  {
    title: "Count down together",
    text: "Same poses, same timer, one strip.",
  },
]

const AUDIENCES = [
  "Long-distance couples",
  "Date nights",
  "Anniversaries",
  "Best friends",
  "Birthdays",
  "Graduations",
  "Solo portraits",
  "Online celebrations",
]

const FAQS = [
  {
    q: "What is AmoreFrame?",
    a: "AmoreFrame is a romantic virtual photobooth. You choose a theme, pose through a guided countdown, and download a polished photostrip — solo or with someone else.",
  },
  {
    q: "Is it only for couples?",
    a: "Not at all. Couples are at the heart of it, but AmoreFrame works for best friends, families, birthdays, graduations, solo portraits, and online celebrations.",
  },
  {
    q: "What is Dual Mode?",
    a: "Dual Mode lets two people join the same booth from different places. You share one countdown, pose at the same time, and get a strip that combines both sides of the moment.",
  },
  {
    q: "How many photos do I get?",
    a: "You can choose 1, 2, 3, or 4 shots per strip. The layout adapts to your choice, so shorter and longer strips both look intentional.",
  },
  {
    q: "Do I need to install an app?",
    a: "No. AmoreFrame runs in your browser on your phone or laptop. You can also add it to your home screen if you want quick access.",
  },
  {
    q: "How long does it take?",
    a: "Most strips take about a minute: pick a theme, follow a few short countdowns, and download your finished strip.",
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
  hidden: { opacity: 0, y: 22 },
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
        className="amoura-page min-h-screen pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] outline-none"
      >
        <Header open={isNavOpen} setOpen={setIsNavOpen} />

        {/* Hero */}
        <section
          className="relative overflow-hidden pt-24 sm:pt-28 max-lg:landscape:pt-20"
          aria-labelledby="hero-title"
        >
          <BackgroundGlow />

          <div className="amoura-container relative grid items-center gap-10 pb-10 max-lg:landscape:grid-cols-[1fr_0.78fr] max-lg:landscape:gap-6 max-lg:landscape:pb-6 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-[1fr_1fr] lg:gap-10 lg:pb-16">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={FADE_UP}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="relative z-10 max-w-[660px]"
            >
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amoura-red-soft/30 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-amoura-pink shadow-[0_0_45px_rgba(194,31,58,0.15)] max-lg:landscape:hidden sm:text-sm">
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Romantic virtual photobooth · Single &amp; Dual Mode</span>
              </div>

              <h1
                id="hero-title"
                className="amoura-serif max-w-[650px] text-balance text-[2.5rem] leading-[1.01] tracking-[-0.03em] text-amoura-cream max-lg:landscape:max-w-none max-lg:landscape:text-[1.9rem] sm:text-[3.4rem] md:text-[3.8rem] lg:text-[3.75rem] xl:text-[4.05rem]"
              >
                Create romantic
                <br />
                photostrips{" "}
                <span className="amoura-script">together,</span>
                <span className="amoura-script block">even from afar.</span>
              </h1>

              <p className="mt-6 max-w-xl text-pretty text-base leading-7 text-amoura-muted max-lg:landscape:mt-3 max-lg:landscape:max-w-none max-lg:landscape:text-sm max-lg:landscape:leading-5 sm:text-lg sm:leading-8">
                Turn date night, a long-distance call, or a quiet solo moment into
                a photostrip you’ll actually keep. Pick a theme, follow the
                countdown, and download it in minutes.
              </p>

              <div className="mt-8 flex flex-col gap-3 max-lg:landscape:mt-4 max-lg:landscape:gap-2 sm:flex-row">
                <Link
                  href={START_SINGLE_HREF}
                  className={`amoura-btn-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold max-lg:landscape:min-h-11 max-lg:landscape:flex-1 max-lg:landscape:px-3 max-lg:landscape:text-[0.78rem] sm:text-base ${FOCUS_RING}`}
                >
                  Start your photostrip
                  <ArrowRight
                    className="h-5 w-5 max-lg:landscape:h-4 max-lg:landscape:w-4"
                    aria-hidden="true"
                  />
                </Link>

                <a
                  href="#dual-mode"
                  className={`amoura-btn-secondary inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold max-lg:landscape:min-h-11 max-lg:landscape:flex-1 max-lg:landscape:px-3 max-lg:landscape:text-[0.78rem] sm:text-base ${FOCUS_RING}`}
                >
                  <Play
                    className="h-5 w-5 max-lg:landscape:h-4 max-lg:landscape:w-4"
                    aria-hidden="true"
                  />
                  See Dual Mode
                </a>
              </div>

              <p className="mt-4 text-xs text-amoura-muted/80 max-lg:landscape:hidden">
                Takes about a minute · Works on your phone or laptop
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5 text-sm text-amoura-muted max-lg:landscape:hidden">
                <TrustPill icon={Camera} text="1–4 guided shots" />
                <TrustPill icon={Heart} text="Made for love" />
                <TrustPill icon={ShieldCheck} text="No app needed" />
              </div>
            </motion.div>

            <div className="relative flex items-center justify-center max-lg:landscape:justify-end lg:justify-end">
              <HeroVisual />
            </div>
          </div>
        </section>

        {/* Quick value */}
        <section className="amoura-container py-8 sm:py-12" aria-label="AmoreFrame at a glance">
          <div className="grid gap-3 rounded-[2rem] border border-amoura-red-soft/20 bg-white/[0.035] p-4 sm:grid-cols-3 sm:p-5">
            <StatCard
              value="1–4"
              label="shots per strip"
              hint="Pick the length you want"
            />
            <StatCard
              value="2"
              label="ways to capture"
              hint="Solo or Dual Mode"
            />
            <StatCard
              value="0"
              label="apps to install"
              hint="Just open the link"
            />
          </div>
        </section>

        {/* Why */}
        <section
          id="why"
          className="amoura-container scroll-mt-24 py-20 sm:py-24"
        >
          <SectionIntro
            eyebrow="Why AmoreFrame"
            title="More than a camera. A little ritual for the two of you."
            text="AmoreFrame makes photo-taking feel like an event again — choose a mood, get ready, follow the countdown, and keep a strip that feels like the moment."
          />

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {REASONS.map((item, index) => (
              <motion.article
                key={item.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                variants={FADE_UP}
                transition={{ duration: 0.4, delay: index * 0.05 }}
                className="amoura-card group flex h-full flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:border-amoura-red-soft/45"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-amoura-red-soft/30 bg-amoura-red/15 text-amoura-red-soft transition-transform group-hover:scale-105">
                  <item.icon className="h-6 w-6" aria-hidden="true" />
                </div>

                <h3 className="text-lg font-semibold text-amoura-cream">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-amoura-muted">
                  {item.text}
                </p>
              </motion.article>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section
          id="how"
          className="amoura-container scroll-mt-24 py-20 sm:py-24"
        >
          <SectionIntro
            eyebrow="How it works"
            title="From “hey” to photostrip in about a minute."
            text="No confusing setup and no heavy editing. Choose a mood, follow the countdown, and leave with a strip that already looks finished."
          />

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <motion.article
                key={step.number}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                variants={FADE_UP}
                transition={{ duration: 0.4, delay: index * 0.05 }}
                className="flex h-full flex-col rounded-[1.75rem] border border-amoura-red-soft/20 bg-white/[0.035] p-5"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amoura-red-soft/25 bg-amoura-red/10 text-amoura-red-soft">
                    <step.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-bold text-amoura-red-soft">
                    {step.number}
                  </p>
                </div>

                <h3 className="text-lg font-semibold text-amoura-cream">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-amoura-muted">
                  {step.text}
                </p>
              </motion.article>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center justify-center gap-3">
            <p className="text-sm text-amoura-muted">
              Ready when you are — the booth takes about a minute.
            </p>
            <Link
              href={START_SINGLE_HREF}
              className={`amoura-btn-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold sm:text-base ${FOCUS_RING}`}
            >
              Open the booth
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Dual Mode */}
        <section
          id="dual-mode"
          className="relative scroll-mt-24 py-20 sm:py-24"
        >
          <BackgroundGlow />

          <div className="amoura-container relative">
            <div className="amoura-glass overflow-hidden rounded-[2rem] p-6 sm:p-10 lg:p-14">
              <div className="grid gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={FADE_UP}
                >
                  <p className="mb-4 text-sm font-semibold uppercase tracking-[0.35em] text-amoura-red-soft">
                    Dual Mode
                  </p>

                  <h2 className="amoura-serif text-balance text-4xl leading-tight text-amoura-cream sm:text-5xl lg:text-6xl">
                    One countdown. Two places. One memory.
                  </h2>

                  <p className="mt-6 text-pretty text-lg leading-8 text-amoura-muted">
                    This is what makes AmoreFrame more than a normal photobooth.
                    Two people can join the same session remotely, pose at the same
                    time, and create a strip that feels connected.
                  </p>

                  <div className="mt-8 space-y-4">
                    <SellingPoint text="Perfect for long-distance couples and online dates." />
                    <SellingPoint text="A shared countdown makes the moment feel synchronized." />
                    <SellingPoint text="The final strip feels like one memory, not two separate selfies." />
                  </div>

                  <div className="mt-8 grid gap-2 sm:grid-cols-3">
                    {DUAL_STEPS.map((step, index) => (
                      <div
                        key={step.title}
                        className="rounded-2xl border border-amoura-red-soft/20 bg-black/25 p-3.5"
                      >
                        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-amoura-red-soft">
                          0{index + 1}
                        </p>
                        <p className="mt-1.5 text-sm font-semibold text-amoura-cream">
                          {step.title}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-amoura-muted">
                          {step.text}
                        </p>
                      </div>
                    ))}
                  </div>

                  <Link
                    href={START_DUAL_HREF}
                    className={`amoura-btn-primary mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-8 py-4 font-semibold ${FOCUS_RING}`}
                  >
                    Create a Dual room
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </Link>
                </motion.div>

                <DualModePreview />
              </div>
            </div>
          </div>
        </section>

        {/* Themes */}
        <section
          id="themes"
          className="amoura-container scroll-mt-24 py-20 sm:py-24"
        >
          <SectionIntro
            eyebrow="Booth themes"
            title="Pick the mood before you pose."
            text="Every strip starts with a feeling. Choose a look, switch filters live, and add props if you’re feeling playful."
          />

          <div className="mt-12 grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {THEMES.map((theme, index) => (
              <ThemeCard key={theme.name} theme={theme} index={index} />
            ))}
          </div>

          <p className="mt-10 text-center text-xs font-semibold uppercase tracking-[0.3em] text-amoura-muted">
            Included in every booth
          </p>

          <div className="mt-4 grid gap-3 rounded-[1.75rem] border border-amoura-red-soft/20 bg-white/[0.035] p-4 sm:grid-cols-2 lg:grid-cols-4">
            {THEME_PERKS.map((perk) => (
              <div
                key={perk.label}
                className="flex items-start gap-3 rounded-2xl bg-black/25 p-3.5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amoura-red-soft/25 bg-amoura-red/10 text-amoura-red-soft">
                  <perk.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-amoura-cream">
                    {perk.label}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-amoura-muted">
                    {perk.note}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* For who */}
        <section
          id="for-who"
          className="amoura-container scroll-mt-24 py-20 sm:py-24"
        >
          <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <div>
              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.35em] text-amoura-red-soft">
                Who it is for
              </p>

              <h2 className="amoura-serif text-balance text-4xl leading-tight text-amoura-cream sm:text-5xl lg:text-6xl">
                Made for the people you’d take a photo with.
              </h2>

              <p className="mt-6 text-pretty text-lg leading-8 text-amoura-muted">
                Couples, best friends, siblings, families, and solo moments. If it
                matters to you, it deserves more than a camera roll.
              </p>

              <div className="mt-8 space-y-4">
                <SellingPoint text="A link is all it takes to share a Dual Mode booth." />
                <SellingPoint text="No editing marathon — your strip is framed for you." />
                <SellingPoint text="Made to look good in chats, feeds, and on your wall." />
              </div>

              <Link
                href={START_SINGLE_HREF}
                className={`mt-7 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-amoura-red-soft transition-colors hover:text-amoura-pink ${FOCUS_RING}`}
              >
                Start solo in under a minute
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {AUDIENCES.map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-amoura-red-soft/20 bg-white/[0.035] px-5 py-4 text-amoura-cream transition-colors hover:border-amoura-red-soft/40"
                >
                  <Check
                    className="mb-3 h-5 w-5 text-amoura-red-soft"
                    aria-hidden="true"
                  />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Brand promise */}
        <section className="amoura-container py-20 sm:py-24">
          <div className="amoura-card-highlight rounded-[2rem] p-8 sm:p-12">
            <div className="grid gap-10 lg:grid-cols-[1fr_0.85fr] lg:items-center">
              <div>
                <Quote
                  className="mb-6 h-10 w-10 text-amoura-red-soft"
                  aria-hidden="true"
                />

                <h2 className="amoura-serif text-balance text-4xl leading-tight text-amoura-cream sm:text-5xl lg:text-6xl">
                  A selfie shows how you looked. A photostrip remembers how it
                  felt.
                </h2>
              </div>

              <div className="space-y-4 text-lg leading-8 text-amoura-muted">
                <p>
                  AmoreFrame is not about taking more photos. It is about making
                  one moment feel intentional.
                </p>
                <p>
                  Open the booth, pick a mood, follow the countdown, and leave with
                  something worth saving.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="amoura-container scroll-mt-24 py-20 sm:py-24"
        >
          <SectionIntro
            eyebrow="FAQ"
            title="Quick answers before your first strip."
            text="Everything you need to know about modes, shots, and keeping your strip. Still curious? The booth is one click away."
          />

          <div className="mx-auto mt-12 max-w-3xl space-y-4">
            {FAQS.map((faq, index) => (
              <FaqItem
                key={faq.q}
                question={faq.q}
                answer={faq.a}
                defaultOpen={index === 0}
              />
            ))}
          </div>

          <div className="mx-auto mt-8 flex max-w-3xl flex-col items-center justify-between gap-4 rounded-3xl border border-amoura-red-soft/20 bg-white/[0.035] p-5 text-center sm:flex-row sm:text-left">
            <div>
              <p className="font-semibold text-amoura-cream">Still deciding?</p>
              <p className="mt-1 text-sm text-amoura-muted">
                Open the booth and see how it feels — no app needed.
              </p>
            </div>

            <Link
              href={START_SINGLE_HREF}
              className={`amoura-btn-primary inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold ${FOCUS_RING}`}
            >
              Start a strip
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Final CTA */}
        <section className="amoura-container pb-24 pt-8">
          <div className="relative overflow-hidden rounded-[2.25rem] border border-amoura-red-soft/30 bg-gradient-to-br from-amoura-red-deep/50 via-amoura-black-soft to-black p-8 text-center shadow-[0_0_90px_rgba(194,31,58,0.22)] sm:p-14">
            <div className="pointer-events-none absolute right-[-10%] top-[-30%] h-72 w-72 rounded-full bg-amoura-red/40 blur-[90px]" />
            <div className="pointer-events-none absolute bottom-[-35%] left-[-8%] h-64 w-64 rounded-full bg-amoura-red-deep/30 blur-[90px]" />

            <div className="relative">
              <Star
                className="mx-auto mb-6 h-10 w-10 fill-amoura-pink text-amoura-pink"
                aria-hidden="true"
              />

              <h2 className="amoura-serif mx-auto max-w-4xl text-balance text-4xl leading-tight text-amoura-cream sm:text-5xl lg:text-6xl">
                Your love story deserves more than a screenshot.
              </h2>

              <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-8 text-amoura-muted">
                Make a strip you’ll want to keep — for date night, a long-distance
                call, or a moment that deserves more than a camera roll.
              </p>

              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href={START_SINGLE_HREF}
                  className={`amoura-btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-8 py-4 font-semibold sm:w-auto ${FOCUS_RING}`}
                >
                  Create your first strip
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Link>

                <Link
                  href={START_DUAL_HREF}
                  className={`amoura-btn-secondary inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-8 py-4 font-semibold sm:w-auto ${FOCUS_RING}`}
                >
                  <Users className="h-5 w-5" aria-hidden="true" />
                  Invite someone to Dual Mode
                </Link>
              </div>

              <p className="mt-5 text-xs text-amoura-muted/80">
                No app download · 1–4 shots · phone or laptop
              </p>
            </div>
          </div>
        </section>

        <Footer />
        <MobileBoothBar hidden={isNavOpen} />
      </main>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }}
      />
    </MotionConfig>
  )
}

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
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-black/70 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur-xl">
        <nav className="amoura-container flex h-16 items-center justify-between gap-3 sm:h-20">
          <Link
            href="/"
            aria-label="AmoreFrame home"
            className={`group flex min-w-0 items-center gap-2.5 ${FOCUS_RING}`}
          >
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-amoura-red-soft/30 bg-black/40 shadow-[0_0_18px_rgba(194,31,58,0.18)] sm:h-12 sm:w-12">
              <Image
                src="/images/amoura_logo.png"
                alt=""
                fill
                sizes="48px"
                priority
                className="object-cover"
              />
            </div>

            <div className="min-w-0">
              <p className="amoura-serif truncate text-2xl leading-none text-amoura-red-soft transition-colors group-hover:text-amoura-pink sm:text-3xl">
                {BRAND_NAME}
              </p>
              <p className="mt-1 hidden text-[0.55rem] font-semibold uppercase tracking-[0.32em] text-amoura-muted sm:block">
                Romantic Photobooth
              </p>
            </div>
          </Link>

          <div className="hidden items-center gap-6 text-sm font-medium text-amoura-muted lg:flex">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-11 items-center rounded-full px-1 transition-colors hover:text-amoura-cream ${FOCUS_RING}`}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="hidden items-center gap-4 lg:flex">
            <Link
              href="/login"
              className={`inline-flex min-h-11 items-center rounded-full px-1 text-sm font-medium text-amoura-muted transition-colors hover:text-amoura-cream ${FOCUS_RING}`}
            >
              Sign in
            </Link>

            <Link
              href={START_SINGLE_HREF}
              className={`amoura-btn-primary inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold ${FOCUS_RING}`}
            >
              Start a strip
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen(!open)}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full border border-amoura-red-soft/25 text-amoura-cream lg:hidden ${FOCUS_RING}`}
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
                className="absolute inset-x-0 top-full max-h-[calc(100svh-4rem)] overflow-y-auto overscroll-contain border-t border-white/5 bg-[#070203]/95 px-6 pb-6 pt-3 shadow-2xl sm:max-h-[calc(100svh-5rem)] lg:hidden"
              >
                <div className="mx-auto flex max-w-md flex-col">
                  {NAV_ITEMS.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex min-h-12 items-center justify-between border-b border-white/5 py-1 text-base font-medium text-amoura-muted transition-colors hover:text-amoura-cream"
                    >
                      {item.label}
                      <ChevronRight
                        className="h-4 w-4 opacity-60"
                        aria-hidden="true"
                      />
                    </a>
                  ))}

                  <div className="mt-4 grid gap-2">
                    <Link
                      href={START_SINGLE_HREF}
                      onClick={() => setOpen(false)}
                      className="amoura-btn-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
                    >
                      Start a strip
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center rounded-full border border-amoura-red-soft/25 px-5 py-2.5 text-sm font-medium text-amoura-cream transition-colors hover:bg-amoura-red/10"
                    >
                      I already have an account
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
    initial={{ opacity: 0, scale: 0.96, y: 20 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
    className="relative mx-auto w-full max-w-[620px] max-lg:landscape:max-w-[280px]"
  >
    <div className="absolute inset-8 rounded-full bg-amoura-red/30 blur-[100px]" />

    <motion.div
      animate={{ y: [0, -10, 0] }}
      transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      className="relative"
    >
      <Image
        src="/images/amoreframe-hero.png"
        alt="AmoreFrame romantic photostrips with couples posing in a photobooth"
        width={900}
        height={600}
        priority
        sizes="(min-width: 1024px) 600px, (min-width: 640px) 80vw, 92vw"
        className="relative z-10 h-auto w-full object-contain drop-shadow-[0_0_55px_rgba(194,31,58,0.35)]"
      />
    </motion.div>

    <div className="absolute -right-1 top-4 z-20 hidden max-lg:landscape:hidden! sm:block lg:-right-3">
      <div className="amoura-glass rounded-2xl px-4 py-3">
        <div className="flex items-center gap-3">
          <Users className="h-5 w-5 text-amoura-red-soft" aria-hidden="true" />
          <div>
            <p className="font-semibold text-amoura-cream">Dual Mode</p>
            <p className="text-xs text-amoura-muted">Together anywhere</p>
          </div>
        </div>
      </div>
    </div>

    <div className="absolute -left-2 bottom-6 z-20 hidden max-lg:landscape:hidden! sm:block lg:-left-4">
      <CountdownBadge />
    </div>
  </motion.div>
))

HeroVisual.displayName = "HeroVisual"

const CountdownBadge = memo(() => {
  const reduceMotion = useReducedMotion()
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (reduceMotion) return

    const timer = window.setInterval(() => {
      setStep((current) => (current + 1) % COUNTDOWN_STEPS.length)
    }, 1100)

    return () => window.clearInterval(timer)
  }, [reduceMotion])

  return (
    <div className="amoura-glass w-[132px] rounded-2xl px-4 py-3" aria-hidden="true">
      <p className="text-[0.58rem] font-semibold uppercase tracking-[0.28em] text-amoura-muted">
        Countdown
      </p>
      <p className="amoura-serif mt-1 h-10 text-4xl leading-none text-amoura-cream">
        {COUNTDOWN_STEPS[step]}
      </p>
      <p className="mt-1 text-[0.65rem] text-amoura-muted">Strike a pose</p>
    </div>
  )
})

CountdownBadge.displayName = "CountdownBadge"

const DualModePreview = memo(() => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.6 }}
    className="relative"
  >
    <div className="rounded-[2rem] border border-amoura-red-soft/30 bg-black/40 p-4 shadow-[0_40px_120px_rgba(0,0,0,0.45)]">
      <div className="relative overflow-hidden rounded-[1.5rem] border border-white/10 bg-gradient-to-br from-black via-[#17070b] to-black p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-amoura-cream">
              Shared booth session
            </p>
            <p className="mt-0.5 text-xs text-amoura-muted">Room 7K2-LOVE</p>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amoura-red/20 px-3 py-1 text-xs text-amoura-pink">
            <span className="h-1.5 w-1.5 rounded-full bg-amoura-red-soft" />
            Synced
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <BoothPerson label="You" />
          <BoothPerson label="Your person" delay />
        </div>

        <div className="amoura-card-highlight mx-auto -mt-7 max-w-sm rounded-3xl p-5 text-center">
          <p className="text-[0.62rem] uppercase tracking-[0.3em] text-amoura-red-soft">
            Countdown
          </p>
          <p className="mt-1 text-5xl font-bold text-amoura-cream">3</p>
          <p className="mt-1 text-xs text-amoura-muted">
            Same moment. Same booth feeling.
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[0.6rem] uppercase tracking-[0.24em] text-amoura-muted">
              Room code
            </p>
            <p className="truncate font-mono text-sm font-semibold text-amoura-cream">
              LOVE-24
            </p>
          </div>

          <span className="shrink-0 rounded-full border border-amoura-red-soft/30 bg-amoura-red/15 px-3 py-1 text-[0.62rem] font-semibold text-amoura-pink">
            Send to your person
          </span>
        </div>
      </div>
    </div>
  </motion.div>
))

DualModePreview.displayName = "DualModePreview"

const BoothPerson = memo(
  ({ label, delay = false }: { label: string; delay?: boolean }) => (
    <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
      <Avatar delay={delay} />
      <span className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-black/50 px-3 py-1 text-xs text-amoura-muted">
        {label}
      </span>
    </div>
  )
)

BoothPerson.displayName = "BoothPerson"

const Avatar = memo(({ delay = false }: { delay?: boolean }) => (
  <motion.div
    animate={{ y: delay ? [0, -5, 0] : [0, 5, 0] }}
    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
    className="flex flex-col items-center"
  >
    <div className="h-16 w-16 rounded-full bg-gradient-to-br from-amoura-pink to-amoura-red" />
    <div className="mt-2 h-12 w-24 rounded-t-full bg-gradient-to-br from-amoura-red/80 to-amoura-red-deep" />
  </motion.div>
))

Avatar.displayName = "Avatar"

const ThemeCard = memo(({ theme, index }: { theme: Theme; index: number }) => (
  <motion.article
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, margin: "-40px" }}
    variants={FADE_UP}
    transition={{ duration: 0.4, delay: index * 0.06 }}
    whileHover={{ y: -6 }}
    className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-amoura-red-soft/20 bg-black/35 transition-colors hover:border-amoura-red-soft/40"
  >
    <div
      className={`relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br ${theme.glow}`}
    >
      <div className="absolute inset-4 rounded-2xl border border-white/10 bg-black/20" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(255,255,255,0.14),transparent_62%)]" />

      <div
        className={`relative grid w-[21%] gap-1 rounded-lg border p-1 shadow-[0_14px_30px_-12px_rgba(0,0,0,0.9)] ${theme.frame}`}
      >
        {[0, 1, 2].map((frame) => (
          <div
            key={frame}
            className={`aspect-[4/3] rounded ${theme.photo}`}
          />
        ))}
        <p
          className={`amoura-serif pt-1 text-center text-[0.7rem] ${theme.label} xl:text-sm`}
        >
          Amore
        </p>
      </div>
    </div>

    <div className="flex flex-1 flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold text-amoura-cream">
          {theme.name}
        </h3>
        <span className="shrink-0 rounded-full border border-amoura-red-soft/25 bg-amoura-red/10 px-2 py-0.5 text-[0.52rem] font-semibold uppercase tracking-[0.14em] text-amoura-pink">
          {theme.tag}
        </span>
      </div>

      <p className="mt-1.5 flex-1 text-sm leading-6 text-amoura-muted">
        {theme.text}
      </p>

      <Link
        href={START_SINGLE_HREF}
        className={`mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-amoura-red-soft transition-colors hover:text-amoura-pink ${FOCUS_RING}`}
      >
        Start with this theme
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  </motion.article>
))

ThemeCard.displayName = "ThemeCard"

const SectionIntro = memo(
  ({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) => (
    <div className="mx-auto max-w-3xl text-center">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.35em] text-amoura-red-soft">
        {eyebrow}
      </p>
      <h2 className="amoura-serif text-balance text-4xl leading-tight text-amoura-cream sm:text-5xl lg:text-6xl">
        {title}
      </h2>
      <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-8 text-amoura-muted">
        {text}
      </p>
    </div>
  )
)

SectionIntro.displayName = "SectionIntro"

const TrustPill = memo(
  ({ icon: Icon, text }: { icon: React.ElementType; text: string }) => (
    <div className="flex items-center gap-3 rounded-2xl border border-amoura-red-soft/20 bg-white/[0.035] px-4 py-3">
      <Icon className="h-4 w-4 text-amoura-red-soft" aria-hidden="true" />
      <span className="text-sm sm:text-base">{text}</span>
    </div>
  )
)

TrustPill.displayName = "TrustPill"

const SellingPoint = memo(({ text }: { text: string }) => (
  <p className="flex gap-3 text-amoura-muted">
    <Check
      className="mt-1 h-5 w-5 shrink-0 text-amoura-red-soft"
      aria-hidden="true"
    />
    <span>{text}</span>
  </p>
))

SellingPoint.displayName = "SellingPoint"

const StatCard = memo(
  ({ value, label, hint }: { value: string; label: string; hint: string }) => (
    <div className="rounded-[1.35rem] border border-white/5 bg-black/25 p-5 text-center">
      <p className="amoura-serif text-4xl text-amoura-cream">{value}</p>
      <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-amoura-muted">
        {label}
      </p>
      <p className="mt-1 text-xs text-amoura-muted/75">{hint}</p>
    </div>
  )
)

StatCard.displayName = "StatCard"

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
      <div className="overflow-hidden rounded-3xl border border-amoura-red-soft/20 bg-white/[0.035] transition-colors hover:border-amoura-red-soft/35">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls={`${panelId}-panel`}
          className={`flex w-full items-center justify-between gap-4 px-5 py-5 text-left text-base font-semibold text-amoura-cream sm:px-6 sm:text-lg ${FOCUS_RING}`}
        >
          <span>{question}</span>
          <Plus
            className={`h-5 w-5 shrink-0 text-amoura-red-soft transition-transform duration-100 ${
              open ? "rotate-45" : ""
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
              transition={{ duration: 0.1, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <p className="px-5 pb-5 leading-7 text-amoura-muted sm:px-6">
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
    <div className="absolute right-[-18%] top-[12%] h-[620px] w-[620px] rounded-full bg-amoura-red/30 blur-[150px]" />
    <div className="absolute left-[-16%] top-[28%] h-[380px] w-[380px] rounded-full bg-amoura-red-deep/25 blur-[130px]" />
  </div>
))

BackgroundGlow.displayName = "BackgroundGlow"

const MobileBoothBar = memo(({ hidden }: { hidden: boolean }) => {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const handleScroll = () => setVisible(window.scrollY > 620)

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
          transition={{ duration: 0.25 }}
          className="fixed inset-x-0 bottom-0 z-40 max-lg:landscape:hidden! lg:hidden"
          style={{
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
            paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
            paddingRight: "max(0.75rem, env(safe-area-inset-right))",
          }}
        >
          <div className="mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-amoura-red-soft/25 bg-[#0b0305]/95 p-2 pl-4 shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-amoura-cream">
                Ready for your strip?
              </p>
              <p className="text-[0.68rem] text-amoura-muted">
                1–4 shots · about a minute
              </p>
            </div>

            <Link
              href={START_SINGLE_HREF}
              className={`amoura-btn-primary inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold ${FOCUS_RING}`}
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
  <footer className="border-t border-white/5 pb-32 pt-12 lg:pb-10">
    <div className="amoura-container">
      <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link
            href="/"
            aria-label="AmoreFrame home"
            className={`inline-flex items-center gap-3 ${FOCUS_RING}`}
          >
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-amoura-red-soft/30 bg-black/40 shadow-[0_0_18px_rgba(194,31,58,0.18)]">
              <Image
                src="/images/amoura_logo.png"
                alt=""
                fill
                sizes="44px"
                className="object-cover"
              />
            </div>

            <div>
              <p className="amoura-serif text-3xl leading-none text-amoura-red-soft">
                {BRAND_NAME}
              </p>
              <p className="mt-1 text-[0.55rem] font-semibold uppercase tracking-[0.3em] text-amoura-muted">
                Romantic Photobooth
              </p>
            </div>
          </Link>

          <p className="mt-4 max-w-sm text-sm leading-6 text-amoura-muted">
            Photostrips for date nights, long-distance love, and every moment in
            between.
          </p>

          <p className="mt-4 flex items-center gap-2 text-xs text-amoura-muted">
            <Heart
              className="h-3.5 w-3.5 fill-amoura-red-soft text-amoura-red-soft"
              aria-hidden="true"
            />
            Made for love, from anywhere.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amoura-cream">
            Explore
          </p>
          <ul className="mt-3 space-y-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className={`inline-flex min-h-11 items-center text-sm text-amoura-muted transition-colors hover:text-amoura-cream ${FOCUS_RING}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amoura-cream">
            Start creating
          </p>
          <ul className="mt-3 space-y-1">
            <li>
              <Link
                href={START_SINGLE_HREF}
                className={`inline-flex min-h-11 items-center text-sm text-amoura-muted transition-colors hover:text-amoura-cream ${FOCUS_RING}`}
              >
                Single Mode
              </Link>
            </li>
            <li>
              <Link
                href={START_DUAL_HREF}
                className={`inline-flex min-h-11 items-center text-sm text-amoura-muted transition-colors hover:text-amoura-cream ${FOCUS_RING}`}
              >
                Dual Mode
              </Link>
            </li>
            <li>
              <Link
                href="/login"
                className={`inline-flex min-h-11 items-center text-sm text-amoura-muted transition-colors hover:text-amoura-cream ${FOCUS_RING}`}
              >
                Sign in
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-3 border-t border-white/5 pt-6 text-xs text-amoura-muted/80 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 Jaymar Maruji. All rights reserved.</p>
        <p className="flex items-center gap-1.5">
          Made with
          <Heart
            className="h-3.5 w-3.5 fill-amoura-red-soft text-amoura-red-soft"
            aria-hidden="true"
          />
          for the moments worth keeping.
        </p>
      </div>
    </div>
  </footer>
))

Footer.displayName = "Footer"
