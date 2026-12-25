import { add, drive, envelope, filter, gainCurve, level, noise, osc, ring, seconds, TAU, type FilterMode, type Random } from './dsp.ts'
import type { Instrument } from './instruments.ts'

const burst = (length: number, attack: number, mode: FilterMode, cutoff: number, q: number, next: Random) =>
  envelope(filter(noise(seconds(length), 1, next), mode, cutoff, q), attack, { attack, release: length * 0.85 })

const hitOnce = (play: (freq: number, next: Random) => Float32Array): Instrument => ({
  rings: true,
  play: ({ freq, random }) => level(filter(play(freq, random), 'low', 8500)),
})

const thump = (length: number, from: number, to: number, speed: number) => {
  const body = osc(seconds(length), 'sine', to, 1, 0, (t) => 1 + (from / to - 1) * Math.exp(-t / speed))
  return envelope(body, 0.02, { attack: 0.002, release: length * 0.9 })
}

export const kick = () => hitOnce((_, next) => {
  const out = drive(thump(0.3, 190, 50, 0.028), 1.6)
  return add(out, burst(0.02, 0.001, 'low', 3200, 0.7, next), 0.35)
})

export const taiko = () => hitOnce((_, next) => {
  const out = drive(thump(0.75, 125, 58, 0.05), 1.8)
  add(out, thump(0.4, 210, 104, 0.04), 0.35)
  return add(out, burst(0.12, 0.001, 'low', 900, 0.8, next), 0.7)
})

export const tom = () => hitOnce((freq, next) => {
  const out = thump(0.45, freq * 1.7, freq, 0.035)
  return add(out, burst(0.05, 0.001, 'low', 1500, 0.8, next), 0.4)
})

export const snare = () => hitOnce((_, next) => {
  const out = burst(0.22, 0.001, 'band', 2300, 0.6, next)
  add(out, thump(0.12, 290, 185, 0.02), 0.9)
  return add(out, burst(0.12, 0.001, 'high', 4200, 0.7, next), 0.35)
})

export const brush = () => hitOnce((_, next) => burst(0.16, 0.018, 'band', 2600, 0.5, next))
export const hat = (length = 0.06) => hitOnce((_, next) => burst(length, 0.001, 'high', 5600, 0.8, next))
export const shaker = () => hitOnce((_, next) => burst(0.09, 0.022, 'band', 5200, 1, next))
export const crash = () => hitOnce((_, next) => burst(1.8, 0.004, 'high', 3000, 0.6, next))

export const clap = () => hitOnce((_, next) => {
  const out = seconds(0.2)
  for (const [at, gain] of [[0, 0.6], [0.011, 0.7], [0.023, 1]] as const) {
    add(out, burst(0.16, 0.001, 'band', 1350, 1.1, next), gain, at)
  }
  return out
})

export const wood = () => hitOnce((freq, next) => {
  const out = seconds(0.14)
  ring(out, freq, 1, 0.09)
  ring(out, freq * 1.63, 0.5, 0.06)
  return add(out, burst(0.012, 0.001, 'band', 2400, 1, next), 0.3)
})

/** A short throaty run of clicks. */
export const frog = (pulses = 4) => hitOnce((freq, next) => {
  const out = seconds(0.34)
  for (let i = 0; i < pulses; i++) {
    const at = i * 0.034
    const lift = 1 + i * 0.05 + next() * 0.02
    ring(out, freq * lift, 0.6 + i * 0.12, 0.045, at)
    ring(out, freq * lift * 2.4, 0.25, 0.022, at)
  }
  return out
})

export const drop = () => hitOnce((freq) => {
  const out = osc(seconds(0.22), 'sine', freq, 1, 0, (t) => 0.7 + 0.5 * Math.min(1, t / 0.05))
  return envelope(out, 0.02, { attack: 0.003, release: 0.19 })
})

/** Held noise that swells and falls once per note. */
const swell = (mode: FilterMode, from: number, to: number, q: number): Instrument => ({
  play: ({ gate, random }) => {
    const length = gate
    const out = noise(seconds(length), 1, random)
    const curve = (t: number) => Math.sin((Math.PI * Math.min(t, length)) / length) ** 2
    filter(out, mode, (t) => from + (to - from) * curve(t) * (0.85 + 0.15 * Math.sin(TAU * 0.7 * t)), q)
    return level(gainCurve(out, curve))
  },
})

export const gust = () => swell('band', 380, 1500, 1.6)
export const surf = () => swell('low', 260, 1500, 0.6)
export const heat = () => swell('low', 120, 420, 1.1)
