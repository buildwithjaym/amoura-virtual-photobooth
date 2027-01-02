import type { MetadataRoute } from "next"

const baseUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://www.amoreframephotobooth.site"

const DISALLOW_PRIVATE_PATHS = [
  "/admin",
  "/admin/",
  "/dashboard",
  "/dashboard/",
  "/auth/",
  "/login",
  "/create-account",
  "/api/",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/booth/single", "/booth/dual", "/llms.txt"],
        disallow: DISALLOW_PRIVATE_PATHS,
      },
      {
        userAgent: [
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "ClaudeBot",
          "PerplexityBot",
          "Google-Extended",
          "Applebot-Extended",
          "Bingbot",
        ],
        allow: ["/", "/booth/single", "/booth/dual", "/llms.txt"],
        disallow: DISALLOW_PRIVATE_PATHS,
      },
    ],
    host: baseUrl,
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
