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

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "AmoreFrame — Romantic Virtual Photobooth",
    template: "%s | AmoreFrame",
  },

  description:
    "Capture 1 to 4 shot photostrips with real-time camera filters, 18+ printed strip designs, and live Dual Mode for couples and friends. Free, mobile-first, and ready to share.",

  applicationName: "AmoreFrame",
  referrer: "origin-when-cross-origin",

  keywords: [
    "AmoreFrame",
    "romantic virtual photobooth",
    "virtual photobooth",
    "online photobooth",
    "couple photobooth",
    "date night photobooth",
    "long distance couple app",
    "long distance photobooth",
    "dual mode photobooth",
    "photo strip maker",
    "2x6 photostrip maker",
    "mobile photobooth",
    "browser photobooth",
    "PWA photobooth",
    "realtime camera filters",
  ],

  authors: [{ name: "AmoreFrame", url: siteUrl }],
  creator: "AmoreFrame",
  publisher: "AmoreFrame",

  category: "photo",
  classification: "Virtual Photobooth Application",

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
    title: "AmoreFrame — Romantic Virtual Photobooth",
    description:
      "Snap single or dual photostrips together with real-time filters, curated strip designs, and instant download & social sharing.",
    type: "website",
    url: "/",
    siteName: "AmoreFrame",
    locale: "en_US",
    images: [
      {
        url: "/images/amoreframe-og.png",
        width: 1200,
        height: 630,
        alt: "AmoreFrame romantic virtual photobooth preview",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "AmoreFrame — Romantic Virtual Photobooth",
    description:
      "Snap single or dual photostrips together with real-time filters and instant social sharing.",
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
  "@type": "WebApplication",
  name: "AmoreFrame",
  url: siteUrl,
  applicationCategory: "PhotographyApplication",
  operatingSystem: "Any",
  description:
    "Romantic virtual photobooth for single and dual sessions with real-time filters, curated photostrip designs, and instant download and sharing.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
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
