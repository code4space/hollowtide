import { clamp, type Spot } from '../../../../stage/canvas'
import type { View } from '../../../../stage/view'
import { spotIn } from '../layout'
import { HIDES } from './dome'
import { MIDDLE, STANDS } from './space'

export interface Prop { name: string; x: number; y: number; flip?: boolean }
export interface OrreryLayout {
  // How large the rings are, 1 on a plain wide page
  size: number
  // Height of their middle above the floor
  heart: number
  // From the middle of the floor to the lens, and how far to the side it may go
  rail: number
  aside: number
  // Where the broken ring hangs, and the end of its chain
  hangs: Spot
  hook: Spot
  props: readonly Prop[]
  lamp: Spot
  nook: Spot
  // Over the edge
  gone: Spot
}

const WIDE: Pick<OrreryLayout, 'hangs' | 'hook' | 'props' | 'lamp' | 'nook' | 'gone'> = {
  hangs: [-122, -58], hook: [-118, -101],
  props: [{ name: 'desk', x: 128, y: 8 }, { name: 'stool', x: 101, y: 16 }, { name: 'seat', x: -134, y: 6 }, { name: 'seat', x: -112, y: -6 }, { name: 'bowl', x: HIDES[0], y: HIDES[1] - 8 }, { name: 'lead', x: 158, y: -40 }],
  lamp: [112, 34], nook: [-58, 58], gone: [-196, 62],
}
const TALL: typeof WIDE = {
  hangs: [-74, -92], hook: [-72, -122],
  props: [{ name: 'stool', x: 80, y: 4 }, { name: 'bowl', x: HIDES[0], y: HIDES[1] - 8 }],
  lamp: [74, 26], nook: [-50, 60], gone: [-120, 70],
}
const RINGS_NEED = { high: 158, half: 98 }
// The dome ends above this
const LONGEST_RAIL = 176

export function orreryLayoutFor(view: View): OrreryLayout {
  const [half, high] = spotIn(view)
  const size = clamp(Math.min(high / RINGS_NEED.high, half / RINGS_NEED.half), 0.62, 1.24)
  const heart = 74 * size + Math.max(0, high - RINGS_NEED.high * size) * 0.24
  const rail = Math.min(high - 4, LONGEST_RAIL)
  return { ...(half < 150 ? TALL : WIDE), size, heart: (heart + MIDDLE) / STANDS, rail, aside: Math.asin(clamp((half - 20) / rail, 0, 0.62)) }
}
