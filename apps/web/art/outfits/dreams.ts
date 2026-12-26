import type { V3 } from '../kit/math.ts'
import type { Outfit } from '../kit/outfit.ts'
import { paint, tint, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)

const wire = paint('#f0b840', { gloss: 0.6 })
const glint = paint('#ffffff', { glow: true })

// Thin, round, and only for thinking
const readingGlasses = (k: Rig) => {
  k.both(() => k.at({ pos: [0.5, 0.17, 1.02], rot: [-3, 26, 0] }, () => {
    const rim = count(17).map((i): V3 => [Math.cos((i / 16) * TAU) * 0.43, Math.sin((i / 16) * TAU) * 0.6, 0])
    k.tube(rim, 0.055, 0.055, wire)
    k.limb([-0.2, 0.3, 0.02], [-0.3, 0.02, 0.02], 0.04, 0.04, glint)
    k.tube([[0.43, 0.1, 0], [0.62, 0.14, -0.34], [0.6, 0.16, -0.9]], 0.055, 0.055, wire)
  }))
  k.tube([[-0.14, 0.24, 1.17], [0, 0.32, 1.2], [0.14, 0.24, 1.17]], 0.055, 0.055, wire)
}

const [CORAL, INK, NIGHT] = ['#ff7461', '#2d2f6b', '#141c4a']

export const OUTFITS_DREAMS: Outfit[] = [
  {
    ids: ['insomnolotl'],
    wear: readingGlasses,
    skin: {
      '#ffc9b5': '#5b6fc4', '#fff0dc': '#aebdf2', '#ff8d8d': '#c68fd8', '#ff9c86': '#3c4c9e', '#6a5a9c': '#e9ecff', '#8c2f4a': '#2a1f5c',
      '#ff7461': '#4358b0', '#2d2f6b': NIGHT, '#fff4e0': '#dfe6ff', '#f4bf4b': '#dfe6f5', '#e2a53c': '#c3cbe6', '#fff6e3': '#e6ecff', '#f3dcbc': '#c5d0f2',
      [tint(CORAL, INK, 0.42)]: '#2b3a80', [tint('#ff9c86', INK, 0.45)]: '#28346f',
      ...Object.fromEntries([0.2, 0.55, 0.85, 1].map((t) => [tint('#ffc9b5', INK, t), tint('#5b6fc4', NIGHT, t)])),
    },
  },
]
