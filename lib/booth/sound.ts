let sharedAudioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!Ctor) return null
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor()
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume()
  }
  return sharedAudioCtx
}

export function playCountdownBeep(isFinal = false) {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = "sine"
  osc.frequency.setValueAtTime(isFinal ? 880 : 620, now)

  gain.gain.setValueAtTime(0.001, now)
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.12)
}

export function playShutterSound() {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  // Short filtered white-noise burst emulating a crisp mechanical shutter click
  const duration = 0.09
  const sampleCount = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < sampleCount; i += 1) {
    const env = Math.pow(1 - i / sampleCount, 2.2)
    data[i] = (Math.random() * 2 - 1) * env
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = "bandpass"
  filter.frequency.setValueAtTime(2200, now)
  filter.Q.setValueAtTime(0.9, now)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.28, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)

  noise.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  noise.start(now)
  noise.stop(now + duration)

  // Secondary subtle low mechanical thump
  const thump = ctx.createOscillator()
  const thumpGain = ctx.createGain()
  thump.type = "triangle"
  thump.frequency.setValueAtTime(160, now)
  thump.frequency.exponentialRampToValueAtTime(65, now + 0.06)

  thumpGain.gain.setValueAtTime(0.14, now)
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)

  thump.connect(thumpGain)
  thumpGain.connect(ctx.destination)
  thump.start(now)
  thump.stop(now + 0.07)
}
