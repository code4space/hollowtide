import { FOOT, PAINTING } from '../../diorama/frame'

export interface RiteFrame {
  // Page pixels for one drawn pixel
  scale: number
  width: number
  height: number
  // Ground between the feet
  x: number
  y: number
  // First painted row, negative with extra sky
  top: number
}

const NARROWEST = 112
const HIGH = 200
// A tall driftkin and the sign above it
const HEADROOM = 112

// As close as the painting allows, always in whole pixels
export function riteFrame(width: number, height: number, ratio = 1): RiteFrame {
  const [wide, high] = [width * ratio, height * ratio]
  const cover = Math.ceil(wide / PAINTING.width - 0.001)
  const ground = high > wide ? 0.44 : 0.62
  const close = Math.min(Math.round(high / HIGH), Math.floor(wide / NARROWEST), Math.max(1, Math.floor((high * ground) / HEADROOM + 0.03)))
  const step = Math.max(1, cover, close)
  const [across, down] = [Math.ceil(wide / step), Math.ceil(high / step)]
  const y = Math.round(down * ground)
  return { scale: step / ratio, width: across, height: down, x: Math.round(across / 2), y, top: FOOT.y - y }
}
