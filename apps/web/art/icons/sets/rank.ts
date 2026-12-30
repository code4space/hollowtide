import type { Hue } from '../kit/palette.ts'
import { box, join, oval, poly, spin, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'
import { heartAt } from './care.ts'

const HINGE = 18.4
const TURNS = [-66, 66, -40, 40, -14, 14]

// One rib of the fan, wide at the rim
const rib = (turn: number, reach: number): Shape =>
  spin(stroke([[12, HINGE, 0.8], [12, HINGE - Math.min(reach, 9 / Math.abs(Math.sin((turn * Math.PI) / 180))), 2.2]]), turn, 12, HINGE)

function shell(hue: Hue, reach: number) {
  const sketch = new Sketch(24)
  for (const turn of TURNS) sketch.fill(rib(turn, reach), hue, { bevel: 2.4, lift: turn < 0 ? 0.08 : -0.06 })
  return sketch
}

// Lower half, always at the same place
const bowl = within(oval(12, 16.2, 9.6, 6.6), box(0, 16.2, 24, 24))
const grooves = join(...[-40, 0, 40].map((turn) => spin(stroke([[12, 18.6, 0.5], [12, 22, 0.5]]), -turn, 12, 16)))
const settle = (sketch: Sketch, hue: Hue) => sketch
  .fill(bowl, hue, { bevel: 3, lift: 0.06 })
  .fill(within(grooves, bowl), hue, { flat: 1, seam: false })

// Shut tight, foot down
const wary = () => shell('stone', 10)
  .fill(poly([[8, 18], [16, 18], [14.6, 21.4], [9.4, 21.4]], 0.6), 'stone', { bevel: 2, lift: 0 })

const curious = () => settle(shell('steel', 8.4)
  .fill(box(3.4, 13.4, 20.6, 17, 1.6), 'night', { flat: 0 })
  .stamp(8, 14, ['##    ##', '##    ##'], { '#': 'spark5' }), 'steel')

const friendly = () => settle(shell('frost', 11)
  .fill(oval(12, 13.8, 4, 3.8), 'pearl', { bevel: 3.4, lift: 0.16 })
  .stamp(10, 12, ['##', '# '], { '#': 'pearl5' }), 'tide')

const near = () => settle(shell('coral', 12.6)
  .fill(heartAt(12, 12, 5.2), 'pearl', { bevel: 3.6, lift: 0.16 }), 'coral')

const devoted = () => settle(shell('venom', 13.2)
  .fill(heartAt(12, 11.4, 6.2), 'coral', { bevel: 4.2, lift: 0.12 })
  .stamp(8, 8, [' ##', '#  '], { '#': 'pearl5' }), 'venom')

const soulbound = () => settle(shell('gold', 13.4)
  .fill(heartAt(12, 11, 7), 'crimson', { bevel: 4.6, lift: 0.1 })
  .stamp(7, 7, [' ##', '#  '], { '#': 'pearl5' }), 'gold')
  .fill(join(star(4, 19.8, 4, 3, 1), star(20, 19.8, 4, 3, 1)), 'lumen', { flat: 5 })

export const rank = { 0: wary, 1: curious, 2: friendly, 3: near, 4: devoted, 5: soulbound }
