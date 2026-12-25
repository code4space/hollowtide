import { rgb } from '../../../diorama/canvas'
import { bar, burst, chance, dot, stamp, stream, type Air } from '../strokes'
import { ease } from '../timeline'
import { glowOf, type RiteLook } from './look'

const ROCKS = [
  ['..aab..', '.aabbc.', 'aabbbcc', 'abbbccd', 'bbccccd', '.ccddd.'],
  ['.aaabb...', 'aaabbbbc.', 'aabbbbccc', 'abbbbcccd', 'bbbbccccd', '.bbcccdd.', '..ccddd..'],
  ['.aab.', 'aabbc', 'abbcc', 'bccdd', '.cdd.'],
]
const BOULDERS = [
  ['...aaaab.....', '..aaaabbbb...', '.aaabbbbbbcc.', 'aaabbbbbbbccc', 'aabbbbbbbcccc', 'abbbbbbbccccd', 'bbbbbccccccdd', '.bbcccccccdd.', '..cccccdddd..', '....ddddd....'],
  ['....aaab...', '..aaaabbbb.', '.aaabbbbbcc', 'aaabbbbbbcc', 'aabbbbbcccc', 'abbbbbccccd', 'bbbbccccddd', '.bbcccccdd.', '...ccddd...'],
]
const EARTH = { a: '#ecc99a', b: '#b98a68', c: '#805a56', d: '#4c3547' }
const SHADE = { a: '#a88470', b: '#805a56', c: '#5c4150', d: '#36263c' }
const DUST = [['.aa.', 'aaab', '.bb.'], ['..aaa..', '.aaaaa.', 'aaaaabb', 'aaabbbb', '.bbbbb.'], ['...aaaa...', '.aaaaaaaa.', 'aaaaaaaaab', 'aaaaaaabbb', 'aaaaabbbbb', '.abbbbbbb.', '...bbbb...']]
const HAZE = { a: '#e4c4a0', b: '#b08c78' }
const COUNT = 70

// Stones leave the ground, circle, and close into a shell
function shell(air: Air, front: boolean) {
  const { ctx, x, y, half, tall, plenty, moment: { t, gather, light, swap, lift, after } } = air
  if (after >= 0) return
  const count = Math.round(COUNT * (0.4 + plenty * 0.6))
  for (let i = 0; i < count; i++) {
    const own = chance(i, 1)
    const level = (i % 7) / 6
    // Only the first come early, the rest join for the shell
    if (i > 24 && swap <= own * 0.5) continue
    const angle = Math.floor(i / 7) * 2.4 + (i % 7) * 0.9 + t * (1.5 - swap)
    const near = Math.sin(angle) >= 0
    if (near !== front) continue
    const up = ease(Math.min(1, Math.max(0, gather * 1.6 - own * 0.6)))
    const close = ease(Math.min(1, Math.max(0, light * 0.5 + swap * 1.1 - own * 0.35)))
    const reach = (74 + own * 30) * (1 - close) + (half + 6) * (1 - Math.abs(level - 0.45) * 0.55) * close
    const high = (16 + own * 60) * up * (1 - close) + (level * tall + lift - 3) * close
    const bob = Math.sin(t * 3 + i) * 3 * up * (1 - close)
    stamp(ctx, i > 24 ? BOULDERS[i % 2]! : ROCKS[i % 3]!, front ? EARTH : SHADE, x + Math.cos(angle) * reach, y + 4 + Math.sin(angle) * reach * 0.26 * (1 - close * 0.5) - high + bob, own > 0.5)
  }
}

// Light finds the seams
function seams({ ctx, x, y, half, tall, moment: { hold, lift, after } }: Air) {
  if (hold <= 0 || after >= 0) return
  for (let i = 0; i < 9; i++) {
    if (hold < i / 9) continue
    const from: [number, number] = [x + (chance(i, 8) - 0.5) * half * 1.6, y - lift - chance(i, 9) * tall]
    const middle: [number, number] = [from[0] + (chance(i, 10) - 0.5) * 18, from[1] - 7]
    bar(ctx, from, middle, '#ffcf6a', 2)
    bar(ctx, middle, [middle[0] + (chance(i, 11) - 0.5) * 16, middle[1] - 8], '#fff6d0')
  }
}

export const stone: RiteLook = {
  glow: glowOf('#ffe6b0', '#e0a666', '#fffbe8'), halo: rgb('#e0a050'), dusk: rgb('#22142e'), call: 'castStone', land: 'shatter',
  waves: { inks: ['#fff0cf', '#ecc99a', '#805a56'], reach: 130 },
  behind(air) {
    shell(air, false)
  },
  before(air) {
    const { ctx, x, y, half, moment: { gather, hold, after } } = air
    shell(air, true)
    seams(air)
    if (after < 0) stream(air, { count: 40, salt: 51, pace: 0.9, strength: gather * (1 - hold) }, ({ age, luck }) => {
      dot(ctx, x + (luck(0) - 0.5) * (half + 60) * 2, y + 8 - age * 44, luck(1) > 0.6 ? 2 : 1, luck(2) > 0.5 ? '#b98a68' : '#ecc99a')
    })
    // Dust rolls away in clean puffs
    if (after > 0 && after < 1.3) for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * Math.PI * 2
      const reach = 24 + (1 - (1 - after / 1.3) ** 2) * (60 + chance(i, 14) * 34)
      const size = Math.min(2, Math.floor((1 - after / 1.3) * (2.2 + chance(i, 15) * 1.4)))
      stamp(ctx, DUST[size]!, HAZE, x + Math.cos(angle) * reach, y + 2 + Math.sin(angle) * reach * 0.26 - after * 6, i % 2 > 0)
    }
    burst(air, { count: 46, salt: 53, speed: 220, fall: 420, lasts: 2.6, up: 1.5 }, ({ index, x: px, y: py, luck }) => stamp(ctx, ROCKS[index % 3]!, EARTH, px, py - 2, luck > 0.5))
  },
}
