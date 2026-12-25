import { hex } from '../../kit/color.ts'
import { boat } from '../kit/built.ts'
import { spread } from '../kit/color.ts'
import { perrinBust } from './figures.ts'
import type { Hour } from './palette.ts'
import { piece } from './sheet.ts'

const CORAL = spread(6, '#3b1a3c', '#6b2d4c', '#a5434f', '#d56654', '#f0926a', '#ffc592')
const MINT = spread(6, '#2f5a6e', '#42808c', '#5da7a3', '#8accb4', '#bfe6c6', '#ecf8da')

export const sailboat = ({ wood, clouds }: Hour, hull = CORAL) => piece('sailboat', 84, 84, [40, 74], (layer) => {
  boat(layer, { x: 40, y: 74, length: 66, hull, trim: wood.at(-1)!, inside: wood[1]!, mast: 66, sail: [...clouds.slice(1), hex('#fff0d2')], stripe: hex('#fff0d2') })
}, { lamp: [[4, -62]] })

// Broad and patched, its keeper leans on the side
export const ferry = (hour: Hour) => piece('ferry', 170, 118, [85, 100], (layer) => {
  const { wood, lamp, stone } = hour
  perrinBust(layer, 92, 63, 60, hour)
  boat(layer, { x: 85, y: 100, length: 142, hull: MINT, trim: wood.at(-1)!, inside: [0, 0, 0], stripe: hex('#fff0d2') })
  // The far side stays hidden behind the near one
  layer.each((color) => (color[0] + color[1] + color[2] === 0 ? wood[1] : undefined))
  layer.rect(30, 20, 3, 54, (x) => wood[x === 30 ? 5 : 3])
  layer.line([[31, 21], [22, 24]], lamp.iron, 2)
  for (const x of [52, 118]) {
    layer.ellipse(x, 88, 6, 6.5, stone[0]!)
    layer.ellipse(x, 88, 5, 5.5, (px, py) => stone[px + py < x + 86 ? 3 : 2])
    layer.ellipse(x, 88, 2, 2.2, stone[0]!)
  }
}, { hook: [[-64, -76]] })
