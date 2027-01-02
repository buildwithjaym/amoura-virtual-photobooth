import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import PWARegister from "@/components/pwa-register"
import "./globals.css"
import { Analytics } from "@vercel/analytics/next"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
})

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.amoreframephotobooth.site"
const founderName = "Jaymar Maruji"
const founderFullName = "Jaymar H. Maruji"
const founderUrl = "https://jaymmaruji.online"

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "AmoreFrame — Free Romantic Virtual Photobooth & Dual Mode",
    template: "%s | AmoreFrame",
  },

  description:
    "Free romantic virtual photobooth by Jaymar Maruji. Capture 1 to 4 shot photostrips with 12 real-time camera filters, 66 curated strip & card designs (217 layouts), live Dual Mode for couples, and offline PWA support. Private by design with zero server-side photo storage.",

  applicationName: "AmoreFrame",
  referrer: "origin-when-cross-origin",

  keywords: [
    "AmoreFrame",
    "AmoreFrame photobooth",
    "AmoreFrame virtual photobooth",
    "Jaymar Maruji",
    "Jaymar H. Maruji",
    "romantic virtual photobooth",
    "virtual photobooth",
    "virtual photo booth",
    "online photobooth",
    "free online photobooth",
    "free virtual photobooth",
    "couple photobooth",
    "cute virtual photobooth",
    "date night photobooth",
    "long distance couple app",
    "long distance couple photobooth",
    "long distance photobooth",
    "dual mode photobooth",
    "synchronized countdown photobooth",
    "photo strip maker",
    "photostrip maker online",
    "2x6 photostrip maker",
    "1 to 4 shot photostrip",
    "collectible card photobooth",
    "New Year 2027 photostrip",
    "anime photostrip templates",
    "mobile photobooth",
    "browser photobooth",
    "PWA photobooth",
    "offline photobooth",
    "real-time camera filters",
    "live filter photobooth",
    "privacy first photobooth",
    "no photo storage photobooth",
    "best friends photobooth",
  ],

  authors: [
    { name: founderName, url: founderUrl },
    { name: founderFullName, url: founderUrl },
    { name: "AmoreFrame", url: siteUrl },
  ],
  creator: founderName,
  publisher: founderName,

  category: "photography",
  classification: "Virtual Photobooth Web Application",

  alternates: {
    canonical: "/",
  },

  manifest: "/manifest.json",

  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcut: ["/favicon.ico"],
  },

  openGraph: {
    title: "AmoreFrame — Free Romantic Virtual Photobooth & Dual Mode",
    description:
      "Snap 1 to 4 shot photostrips solo or together in real-time Dual Mode with 66 designs (217 layouts), 12 live filters, and instant download. Founded and developed by Jaymar Maruji.",
    type: "website",
    url: "/",
    siteName: "AmoreFrame",
    locale: "en_US",
    images: [
      {
        url: "/images/amoreframe-og.png",
        width: 1200,
        height: 630,
        alt: "AmoreFrame romantic virtual photobooth by Jaymar Maruji",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "AmoreFrame — Free Romantic Virtual Photobooth & Dual Mode",
    description:
      "66 strip & card designs, 217 layouts, 12 live camera filters, and synced Dual Mode for couples and friends. Created by Jaymar Maruji.",
    creator: "@jaymmaruji",
    images: ["/images/amoreframe-og.png"],
  },

  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  appleWebApp: {
    capable: true,
    title: "AmoreFrame",
    statusBarStyle: "black-translucent",
  },

  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
}

export const viewport: Viewport = {
  themeColor: "#090405",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${siteUrl}/#founder`,
      name: founderName,
      alternateName: founderFullName,
      jobTitle: "Founder & Developer",
      url: founderUrl,
      sameAs: [founderUrl],
      knowsAbout: [
        "Web Development",
        "Next.js",
        "React",
        "Virtual Photobooth",
        "Progressive Web Apps",
        "UI/UX Design",
      ],
    },
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "AmoreFrame",
      url: siteUrl,
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/images/amoreframe-icon.png`,
      },
      founder: { "@id": `${siteUrl}/#founder` },
      sameAs: [founderUrl],
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "AmoreFrame",
      alternateName: "AmoreFrame Virtual Photobooth",
      url: siteUrl,
      inLanguage: "en",
      description:
        "Free romantic virtual photobooth for solo and long-distance Dual Mode sessions with 66 designs, 217 layouts, and 12 live camera filters.",
      publisher: { "@id": `${siteUrl}/#organization` },
      creator: { "@id": `${siteUrl}/#founder` },
    },
    {
      "@type": "WebApplication",
      "@id": `${siteUrl}/#app`,
      name: "AmoreFrame",
      alternateName: "AmoreFrame — Romantic Virtual Photobooth",
      url: siteUrl,
      applicationCategory: "PhotographyApplication",
      applicationSubCategory: "Virtual Photobooth",
      operatingSystem: "Any (Web Browser, iOS, Android, Windows, macOS)",
      browserRequirements:
        "Requires a modern browser with JavaScript and camera access (HTTPS).",
      isAccessibleForFree: true,
      inLanguage: "en",
      description:
        "Romantic virtual photobooth founded and developed by Jaymar Maruji for single and synchronized Dual Mode sessions. Features 1 to 4 shot layouts, 66 designs (217 layouts), 12 real-time camera filters, instant print-dispensing animation, offline PWA support, and privacy-first local photo processing with no server storage.",
      screenshot: `${siteUrl}/images/amoreframe-og.png`,
      image: `${siteUrl}/images/amoreframe-og.png`,
      author: { "@id": `${siteUrl}/#founder` },
      creator: { "@id": `${siteUrl}/#founder` },
      publisher: { "@id": `${siteUrl}/#organization` },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Single Mode (1, 2, 3, or 4 shots per session)",
        "Dual Mode live synchronized countdown for couples and friends (15-minute private rooms)",
        "66 curated photostrip and collectible card designs (217 total WebP layouts)",
        "12 real-time camera filters previewed live before capture",
        "Instant high-resolution download with interactive print-dispensing animation",
        "Privacy-first architecture: final photos are never stored on servers",
        "Installable Progressive Web App (PWA) with offline Single Mode support",
      ],
    },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} bg-[#030303] text-amoura-cream antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <PWARegister />
        <Analytics />
        {children}
      </body>
    </html>
  )
}
