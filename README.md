<div align="center">

<!-- Animated Wave Header -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:090405,50:70101f,100:c21f3a&height=210&section=header&text=AmoreFrame&fontSize=58&fontColor=f8eeee&fontAlignY=38&desc=Romantic%20%26%20Social%20Virtual%20Photobooth&descAlignY=60&descSize=18&animation=fadeIn" alt="AmoreFrame Banner" width="100%" />

<!-- Animated Typing Tagline -->
<a href="https://www.amoreframephotobooth.site">
  <img src="https://readme-typing-svg.demolab.com?font=Georgia&weight=700&size=22&duration=3200&pause=900&color=FF5F7A&center=true&vCenter=true&width=640&lines=Capture+the+moment%2C+beautifully.;1%2C+2%2C+3%2C+or+4+Shots+%E2%80%94+Your+Strip%2C+Your+Way.;12+Real-Time+Filters+%2B+26+Strip+%26+Card+Designs.;Seamless+Dual+Mode+with+Synced+Pose+Guides." alt="AmoreFrame Typing Animation" />
</a>

<br />

<!-- Tech Stack Badges -->
![Next.js](https://img.shields.io/badge/Next.js_16.2-030303?style=for-the-badge&logo=nextdotjs&logoColor=f8eeee)
![React](https://img.shields.io/badge/React_19-120609?style=for-the-badge&logo=react&logoColor=ff5f7a)
![TypeScript](https://img.shields.io/badge/TypeScript_5-1a0a0e?style=for-the-badge&logo=typescript&logoColor=f3a2b1)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-120609?style=for-the-badge&logo=tailwindcss&logoColor=ff5f7a)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-70101f?style=for-the-badge&logo=framer&logoColor=f8eeee)
![Supabase](https://img.shields.io/badge/Supabase-090405?style=for-the-badge&logo=supabase&logoColor=ff5f7a)
![PWA](https://img.shields.io/badge/PWA_Ready-c21f3a?style=for-the-badge&logo=pwa&logoColor=ffffff)

</div>

---

## ✨ Overview

**AmoreFrame** is a romantic & social virtual photobooth Progressive Web App (PWA) built for **one-handed mobile ergonomics** and **interactive desktop control**. Whether you are taking a solo portrait, celebrating with friends, or connecting with a partner across the miles in **Dual Mode**, AmoreFrame turns your browser camera into a tactile, studio-grade photobooth.

---

## 🎯 Core Features

### 📸 Single Mode (`/booth/single`)
* **3-Step Guided Flow**: `1. Shots (1–4)` → `2. Filter & Shoot` → `3. Strip Studio`.
* **Flexible Shot Count (`1`, `2`, `3`, or `4`)**: Choose your exact frame count before shooting—every preview and exported strip adapts dynamically.
* **iPhone-Style Interactive Dock**: Glassmorphic side dock on desktop and thumb-zone bottom dock on mobile with a circular shutter ring and instant retake.
* **12 Real-Time Camera Filters**: Preview filters live on the camera feed before snapping, with 1:1 CSS-to-Canvas parity.

### 💞 Dual Mode (`/booth/dual`)
* **Private Rooms & Invite Links**: Create a room and share an origin-aware invite link (`localhost` in dev, production domain online).
* **Auth-Preserved Invites**: Partners opening an invite link while logged out are redirected to Sign Up / Sign In and automatically returned straight to the room after Google OAuth.
* **Seamless One-Screen Stage**: Side-by-side WebRTC video feeds rendered edge-to-edge with **zero center divider**, making both partners feel like they are in the same booth.
* **Interactive Pose Guide**: Optional prompt modal and translucent white SVG silhouette overlays (**Half-Heart Together**, **Lean In & Smile**, **Cute Peace Signs**, **Shoulder-to-Shoulder**) with `Prev / Next / Exit` controls.
* **Synchronized Countdown & Composite Export**: Real-time Supabase broadcast + WebRTC syncs countdowns and merges both partners into a single photostrip.

### 🎨 Inline Strip & Card Studio (`/booth/result`)
* **One-Page Inline Stepper**: `1. Design` → `2. Stickers` → `3. Filters` → `4. Caption` → `5. Ready` (no cramped modal popups).
* **26+ Strip & Collectible Card Designs**: Includes classic, romantic, holographic card, and **12 December/Christmas/Winter/Aesthetic frames**.
* **High-Resolution HTML5 Canvas Export**: Crisp PNG download with custom borders, corner stickers, captions, and seasonal decorations.

---

## 🎨 Filters & Frame Designs

<details>
<summary><b>🌈 12 Real-Time Camera Filters (Click to expand)</b></summary>

| Filter | Mood | Style |
| :--- | :--- | :--- |
| **Original** | Natural tone | Unfiltered true-to-life capture |
| **Warm Glow** | Soft & cozy | Gentle warmth with subtle sepia |
| **Dreamy Rosé** | Romantic tint | Soft blush saturation & brightness |
| **Soft Peach** | Flattering glow | Bright, warm skin-friendly tone |
| **Velvet Noir** | Moody crimson | Rich contrast for dark-room vibes |
| **Cozy Cocoa** | Holiday warmth | Deep espresso & amber tones |
| **Golden Hour** | Sunlit warmth | Vibrant golden-hour saturation |
| **Winter Frost** | Crisp December | Cool icy clarity & soft highlights |
| **Cool Midnight** | Crisp & clean | Cool-toned night editorial look |
| **Vintage Film** | 90s nostalgia | Analog warmth & muted saturation |
| **Cinema Fade** | Editorial contrast | Punchy film-grade contrast |
| **B&W Film** | Classic mono | Timeless high-contrast monochrome |

</details>

<details>
<summary><b>🖼️ 12 Holiday, Winter & Aesthetic Strip Frames + Classic & Card Collection (Click to expand)</b></summary>

* **December & Holiday**: `Christmas Eve` 🎄, `Candy Cane` ★, `Santa Velvet` 🎁, `Gingerbread` 🍪, `New Year Gold` 🥂
* **Winter & Cozy**: `Winter Snow` ❄️, `Hot Cocoa` ☕, `December Nights` ✦, `Frosted Pine` ❅
* **Aesthetic & Editorial**: `Matcha Cream` 🍵, `Lavender Mist` 💜, `Daily Love` ❖
* **Signature & Fun**: `Noir Date`, `Soft Romance`, `Crimson Velvet`, `Rose Gold Luxe`, `Espresso Film`, `Y2K Cyber`, `Vintage Film`, `Barkada Fun`, `Pure White`, `Midnight Luxe`, `Kawaii Love`, `Retro Pop`, `Golden Hour`, `Cherry Blossom`
* **Collectible Holo Cards**: `Electric Match`, `Rose Aura`, `Cosmic Vow`

</details>

---

## 🧭 Architecture & User Flows

```mermaid
flowchart LR
  A["Dashboard / Invite Link"] --> B{"Mode"}
  B -->|Single Mode| C["Step 1: Pick 1–4 Shots"]
  C --> D["Step 2: Live Filters + Shoot"]
  D --> E["Step 3: Inline Strip & Card Studio"]
  B -->|Dual Mode| F["Create / Join Room"]
  F -->|Unauthenticated| G["Login / Sign Up (?next preserved)"]
  G --> F
  F --> H["Waiting Room (Presence + Ready)"]
  H --> I["Seamless Dual Stage + Pose Guide"]
  I --> E
  E --> J["High-Res Canvas Download"]
```

---

## 🎨 Brand Color Palette

AmoreFrame uses a consistent crimson-noir & rose token system defined in [`app/globals.css`](app/globals.css):

| Token | Hex / Value | Role |
| :--- | :--- | :--- |
| `--amoura-black` | `#030303` | Primary canvas background |
| `--amoura-black-soft` | `#090405` | Elevated dark surface |
| `--card` | `#120609` | Card & studio panel surface |
| `--amoura-red` | `#c21f3a` | Primary brand crimson |
| `--amoura-red-deep` | `#70101f` | Deep accent & ambient glow |
| `--amoura-red-soft` | `#ff5f7a` | Interactive highlight & focus ring |
| `--amoura-pink` | `#f3a2b1` | Soft badge & secondary accent |
| `--amoura-cream` | `#f6e7df` | Warm heading & primary text |
| `--amoura-muted` | `#b9a3a6` | Muted helper & caption text |

---

## 📁 Project Structure

```text
photobooth/
├── app/
│   ├── auth/callback/          # Supabase OAuth callback (preserves ?next redirect)
│   ├── booth/
│   │   ├── single/             # Single Mode 3-step booth
│   │   ├── result/             # One-page Inline Strip & Card Studio
│   │   └── dual/               # Dual Mode room creation, lobby, capture & result
│   ├── create-account/         # Google OAuth sign-up (preserves Dual invites)
│   ├── login/                  # Google OAuth sign-in (preserves Dual invites)
│   ├── dashboard/              # Authenticated user hub
│   └── globals.css             # Tailwind v4 theme & AmoreFrame color tokens
├── components/
│   ├── booth/                  # BoothStepper, ShotCountStep, FilterCarousel
│   ├── dual/                   # DualRoomClient, DualCaptureClient, PoseGuideOverlay
│   └── ui/                     # shadcn/ui primitives (Radix UI)
├── lib/
│   ├── auth/                   # Redirect sanitization & sessionStorage persistence
│   ├── booth/                  # Shared 1–4 shot options & 12 live filters
│   └── dual/                   # Room helpers & shared Dual Mode types
└── utils/supabase/             # SSR, browser, and middleware Supabase clients
```

---

## 🚀 Getting Started

> **Package Manager**: This project strictly uses **`npm`** and **`npx`**.

### 1. Clone & Install

```bash
git clone https://github.com/buildwithjaym/amoura-virtual-photobooth.git
cd amoura-virtual-photobooth
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_SITE_URL=https://www.amoreframephotobooth.site
```

> **Tip**: In development on `http://localhost:3000`, Google OAuth and Dual Mode invite links automatically use `window.location.origin` so you stay on `localhost:3000`.

### 3. Run Locally

```bash
npm run dev      # Start Next.js 16 dev server at http://localhost:3000
npm run lint     # Run ESLint
npm run build    # Verify TypeScript & production build
```

---

<div align="center">

<!-- Animated Wave Footer -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:c21f3a,50:70101f,100:090405&height=110&section=footer&animation=fadeIn" alt="AmoreFrame Footer" width="100%" />

**Built with ❤️ for unforgettable moments — AmoreFrame**

</div>
