import { hex, ramp, type RGB } from '../../kit/color.ts'

// Matches the creature renderer
const INK = hex('#140d2a')
const INK_PULL = 0.62

const BASES = {
  tide: '#2f8bd0',
  ember: '#e4572b',
  bloom: '#52ad48',
  gale: '#2fb3a0',
  stone: '#a57c58',
  spark: '#f5c832',
  frost: '#94d4f0',
  venom: '#9d55d8',
  gloom: '#6152ab',
  lumen: '#f7dc8c',
  brass: '#dc9a35',
  gold: '#f3b23f',
  amber: '#ee8a1c',
  bronze: '#c4713c',
  steel: '#a3b0cc',
  slate: '#565b80',
  wood: '#98592f',
  cream: '#eedcb6',
  coral: '#ee6f66',
  crimson: '#d63447',
  pearl: '#dcdaf0',
  night: '#2b2a5e',
} as const

export type Hue = keyof typeof BASES
export type Tone = -1 | 0 | 1 | 2 | 3 | 4 | 5

const PALETTE = Object.fromEntries(
  Object.entries(BASES).map(([hue, base]) => {
    const tones = ramp(base, { contrast: 1.12 })
    const line = tones[0]!.map((c, i) => Math.round(c + (INK[i]! - c) * INK_PULL)) as RGB
    return [hue, [line, ...tones]]
  }),
) as Record<Hue, RGB[]>

// Tone -1 is the tinted outline
export const color = (hue: Hue, tone: Tone): RGB => PALETTE[hue][tone + 1]!
