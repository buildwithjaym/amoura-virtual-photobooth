"use client"

import { motion } from "framer-motion"
import { Film, Sparkles } from "lucide-react"

export function PhotoProcessingOverlay({
  label = "Developing your photostrip...",
  sublabel = "Applying lighting, borders, and print finish",
}: {
  label?: string
  sublabel?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.25 }}
      className="flex h-full w-full flex-col items-center justify-center rounded-[1.4rem] border border-amoura-red-soft/25 bg-black/75 p-6 text-center backdrop-blur-xl"
    >
      <div className="relative mb-5 flex h-20 w-20 items-center justify-center">
        <motion.span
          animate={{ scale: [1, 1.25, 1], opacity: [0.45, 0.15, 0.45] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 rounded-full bg-amoura-red/35"
        />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-amoura-red-soft/40 bg-amoura-red/15 shadow-[0_0_30px_rgba(194,31,58,0.35)]">
          <Film className="h-7 w-7 animate-pulse text-amoura-red-soft" />
        </div>
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-full border border-amoura-red-soft/25 bg-amoura-red/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amoura-pink">
        <Sparkles className="h-3 w-3" />
        Processing
      </div>

      <p className="amoura-serif mt-3 text-2xl text-amoura-cream sm:text-3xl">
        {label}
      </p>
      <p className="mt-1.5 max-w-xs text-xs leading-5 text-amoura-muted sm:text-sm">
        {sublabel}
      </p>

      <div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-white/10">
        <motion.div
          initial={{ x: "-100%" }}
          animate={{ x: "100%" }}
          transition={{ duration: 1.05, repeat: Infinity, ease: "easeInOut" }}
          className="h-full w-1/2 rounded-full bg-gradient-to-r from-amoura-red-deep via-amoura-red-soft to-amoura-pink"
        />
      </div>
    </motion.div>
  )
}
