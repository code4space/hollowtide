import type { V3 } from '../../kit/math.ts'
import { paint, type Rig } from '../../kit/rig.ts'
import { count, curve, mix } from '../kit.ts'
import { lily } from './growth.ts'

const mist = paint('#a9b3dc', { light: '#fdf2ff', shade: '#3a2a78', contrast: 0.9 })
const thin = paint('#8e93cc', { light: '#e6dcff', shade: '#3a2a78', contrast: 0.8 })
const line = paint('#554288', { contrast: 0.5 })

// Nobody yet. It has the smile already, the rest it borrows from one of you
export function borrowed(k: Rig) {
  k.soft(0.4, () => {
    k.ball([0, 2.05, 0], [1.05, 0.92, 0.9], mist)
    k.ball([0, 1.0, 0], [0.72, 0.8, 0.62], mist)
    k.both(() => k.limb([0.6, 2.6, -0.1], [0.92, 3.15, -0.15], 0.34, 0.2, mist))
    k.both(() => k.limb([0.6, 1.2, 0.1], [1.15, 0.85, 0.5], 0.26, 0.17, mist))
    // Runs out where its feet should be
    const wisp = curve([[0, 0.7, 0], [0.15, 0.2, 0], [-0.2, -0.2, 0.1], [-0.75, -0.3, 0.2]], 4)
    wisp.slice(1).forEach((to, i) => k.limb(wisp[i]!, to, mix(0.62, 0.1, i / wisp.length), mix(0.62, 0.1, (i + 1) / wisp.length), thin))
  })
  const on = (x: number, y: number): V3 => [x, 2.05 + y, 0.9 * Math.sqrt(Math.max(0, 1 - (x / 1.05) ** 2 - (y / 0.92) ** 2)) + 0.03]
  k.tube(count(15).map((i) => { const along = (i / 14) * 2 - 1; return on(along * 0.62, -0.32 + 0.2 * along * along) }), 0.045, 0.045, line)
  k.both(() => k.tube(count(7).map((i) => { const along = (i / 6) * 2 - 1; return on(0.46 + along * 0.2, 0.06 + 0.09 * along * along) }), 0.05, 0.05, line))
  lily(k, [0.1, 2.9, 0.1], 0.42, [16, 0, -8])
}
