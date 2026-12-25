export const PAINTING = { width: 320, height: 240 }
// Where the driftkin stands, in the painting
export const FOOT = { x: 160, y: 196 }
const HORIZON = 134

// The least that may be seen of the painting
const LEAST = { width: 180, height: 150 }
// Things at the sides step in when there is less room
const FULL = 300
const PULL = 0.35
const FRAMING = 230

export interface Frame {
  // Page pixels for one drawn pixel
  scale: number
  width: number
  height: number
  left: number
  top: number
  // How far the middle and the near things move inwards or outwards
  pull: number
  inset: number
}

interface Box { width: number; height: number }

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export function frameOf(box: Box, ratio = 1, focus: 'kin' | 'view' = 'kin'): Frame {
  const [wide, high] = [box.width * ratio, box.height * ratio]
  const cover = Math.max(1, Math.ceil(Math.max(wide / PAINTING.width, high / PAINTING.height) - 0.001))
  const close = Math.floor(Math.min(wide / LEAST.width, high / LEAST.height))
  const step = focus === 'kin' ? Math.max(cover, close) : cover
  const [width, height] = [Math.ceil(wide / step - 0.001), Math.ceil(high / step - 0.001)]
  const top = focus === 'kin' ? FOOT.y - height * 0.84 : HORIZON - height * 0.7
  return {
    scale: step / ratio, width, height,
    left: Math.round((PAINTING.width - width) / 2),
    top: clamp(Math.round(top), 0, PAINTING.height - height),
    pull: Math.round((Math.max(0, FULL - width) / 2) * PULL),
    inset: Math.round(Math.max(0, FRAMING - width) / 4) + 2,
  }
}
