<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AGENTS.md — AmoreFrame Photobooth Guidelines

## 1. Project Overview & Stack
- **Product**: **AmoreFrame** — a romantic & social virtual photobooth (Single Mode & Dual Mode) built with **Next.js 16** (App Router), **React 19**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui** (`radix-ui`), **Lucide Icons**, **Framer Motion**, and **Supabase**.
- **Primary Goal**: Deliver an exceptional, effortless **UX and UI** that feels like a real, joyful photobooth—fast, tactile, responsive, and easy to use with **one hand** on mobile.

---

## 2. Package Manager & Commands (STRICT: `npm` ONLY)
- **ONLY use `npm` and `npx`**. Never use `pnpm`, `yarn`, or `bun`, and never commit `pnpm-lock.yaml`, `yarn.lock`, or `bun.lockb`.
- Standard commands:
  - `npm install` / `npm install <pkg>`
  - `npm run dev` — start local Next.js dev server
  - `npm run build` — verify production build & TypeScript types
  - `npm run lint` — run ESLint (`eslint-config-next`)
  - `npx shadcn@latest add <component>` — add shadcn/ui primitives

---

## 3. Component-First Architecture
- **Always build with modular, reusable components.** Do not put large feature flows, canvas renderers, or UI sections into monolithic page/client files.
- Refactor and organize UI & booth logic into focused modules under `components/`:
  - `components/ui/` — shadcn/ui primitives (`button`, `card`, `dialog`, `badge`, `input`, etc.)
  - `components/photostrips/` — photostrip & card templates, `PhotostripFrame`, `PhotoStripImage`, design definitions, and canvas export helpers
  - `components/booth/` — reusable booth building blocks (camera preview with real-time filters, thumb-zone capture bar, shot-count selector, countdown overlay, emoji/prop overlay layer, filter & design carousels)
  - `components/dual/` — Dual Mode room and synchronized capture components
- Keep Server Components (`app/**/page.tsx`) thin and delegate interactive state to focused `"use client"` components.
- Share types, constants, and pure helpers in `lib/` rather than duplicating logic across Single Mode and Dual Mode.

---

## 4. Brand Colors & Visual Identity (Preserve & Refine)
- **Do NOT change the AmoreFrame brand palette.** All color tokens are defined in `app/globals.css` (`:root` / `@theme inline`). Always reference CSS variables or Tailwind theme tokens rather than inventing unrelated colors:
  - **Backgrounds**: `--amoura-black` (`#030303`), `--amoura-black-soft` (`#090405`), `--card` (`#120609`), `--secondary` (`#1a0a0e`), `--muted` (`#17090c`)
  - **Primary / Accent**: `--amoura-red` (`#c21f3a`), `--amoura-red-deep` (`#70101f`), `--amoura-red-soft` (`#ff5f7a`), `--amoura-pink` (`#f3a2b1`)
  - **Text & Neutrals**: `--foreground` (`#f8eeee`), `--amoura-cream` (`#f6e7df`), `--amoura-muted` (`#b9a3a6`)
  - **Surfaces & Glow**: `--amoura-glass` (`rgba(28, 8, 12, 0.58)`), `--amoura-border` (`rgba(255, 95, 122, 0.22)`), `--amoura-glow` (`0 0 45px rgba(194, 31, 58, 0.38)`)
- **How to improve**: Enhance contrast, surface hierarchy, glassmorphism clarity, subtle hover/press states, focus rings (`--ring`), and smooth Framer Motion transitions while staying 100% faithful to the dark crimson-noir & rose palette.

---

## 5. UX, UI & One-Handed Mobile Ergonomics
Every screen—especially `/booth/single`, `/booth/dual`, and `/booth/result`—must be effortless to operate with **one thumb** on mobile:
- **Thumb-Zone Controls**: Place primary actions (shutter button, retake, next/continue, filter/strip/emoji tabs, download) in a sticky or anchored **bottom control dock** within easy thumb reach. Avoid forcing users to reach the top corners for frequent actions.
- **Generous Tap Targets**: Interactive buttons, swatches, and selector pills must be at least `44px × 44px` (prefer `48px+` for primary capture/export buttons) with comfortable spacing to prevent mis-taps.
- **Horizontal Scrollable Pickers**: Use smooth horizontal snap/scroll strips for filters, shot counts, strip designs, and emoji props so users can swipe effortlessly with one thumb without vertical page jumping.
- **Clear Booth Feedback**: Provide unmistakable visual states for camera permission, countdowns, shutter flash, shot progress (`1/4`, `2/4`, etc.), and export/save loading—never leave the user guessing what to do next.
- **Mobile Viewport Discipline**: Use `100dvh`-friendly layouts so the camera viewfinder and bottom thumb dock fit cleanly on screen without awkward scrolling during capture.

---

## 6. Core Booth Feature Standards

### A. Flexible Shot Count (`1`, `2`, `3`, or `4` Photos)
- Users must be able to choose **1, 2, 3, or 4** shots before/during their session (do not hardcode `MAX_SHOTS = 3`).
- Both **Single Mode** and **Dual Mode** capture flows, progress indicators, and **strip/card preview + canvas export** in `components/photostrips/` must dynamically adapt layout, spacing, and aspect ratios for 1, 2, 3, and 4 frames.

### B. Expanded Photostrip & Card Designs
- Build a rich, extensible library of photostrip and collectible card designs in `components/photostrips/`.
- Every design must render identically in the **live React preview** and the **high-resolution HTML5 Canvas download**, adapting cleanly to 1, 2, 3, or 4 photos and optional captions/dates/branding.

### C. Real-Time Camera Filters
- Apply **real-time filters** directly on the live camera viewfinder (e.g., Warm Romance, Noir B&W, Vintage Film, Soft Glow, Rosé, Cool Midnight, etc.) so users see the look *before* taking the shot.
- Support switching filters live during capture and refining/changing filters in the result editor, with accurate CSS-to-Canvas filter parity on export.

### D. Interactive Emoji & Prop Overlays (e.g., Eyeglasses, Hearts, Sparkles)
- Support fun, optional **emoji & prop overlays** (such as eyeglasses 🕶️/👓, heart eyes, bows, crowns, sparkles, cute stamps) that users can toggle, place, or layer onto their booth experience.
- Keep the picker clean, categorized, and thumb-friendly, and ensure selected overlays are accurately composited onto the final exported photostrip/image.

---

## 7. Verification Before Finishing
After making UI or booth changes:
1. Run `npm run lint` and `npm run build` to confirm zero lint or TypeScript/build errors.
2. Verify responsive layout at mobile width (one-handed thumb-zone usability) as well as desktop.
3. Confirm all brand color tokens in `app/globals.css` remain intact and consistent.
