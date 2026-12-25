import { FLOOR_EDGE, LAYOUTS, type Layout } from './layouts'

export interface Camera {
  // Screen pixels for one drawn pixel, always whole
  scale: number
  width: number
  height: number
  left: number
  top: number
  layout: Layout
}

const WORLD = 880
const LANDSCAPE = { width: 560, height: 318 }
const PORTRAIT = 256

function scaleFor(width: number, height: number) {
  if (width < height) return width < 640 ? 2 : Math.max(2, Math.round(width / PORTRAIT))
  const fitting = Math.floor(Math.min(width / LANDSCAPE.width, height / LANDSCAPE.height))
  return Math.max(1, fitting, Math.ceil(width / WORLD))
}

// Short phones give up some quay wall for headroom
const [HEADROOM, WALL] = [210, 16]
const sinkOf = (layout: Layout, room: number) => (layout.name === 'tall' ? Math.round(Math.min(WALL, Math.max(0, HEADROOM - room))) : 0)

// `inset` is the height the board covers at the bottom
export function frame(width: number, height: number, inset: number): Camera {
  const scale = scaleFor(width, height)
  const [across, down] = [Math.ceil(width / scale), Math.ceil(height / scale)]
  const layout = width < height ? LAYOUTS.tall : LAYOUTS.wide
  const left = Math.max(0, Math.min(WORLD - across, Math.round(layout.middle - across / 2)))
  return { scale, width: across, height: down, left, top: FLOOR_EDGE + Math.round(inset / scale) - down - sinkOf(layout, (height - inset) / scale), layout }
}
