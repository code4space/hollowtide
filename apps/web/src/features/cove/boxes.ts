import type { SpriteInfo } from '../hub/scene/data'
import { FLAT, type Thing } from './coveMap'

// Where something is drawn. A higher `front` covers a lower one.
export interface Box { left: number; right: number; top: number; bottom: number; front: number }
export interface Pictures { info: (sprite: string) => Pick<SpriteInfo, 'at' | 'foot'> }
type Drawn = Pick<Thing, 'sprite' | 'x' | 'y' | 'flip'>

// Small things are still as large as a finger
const LEAST = 24
const grown = (low: number, high: number) => {
  const more = Math.max(0, LEAST - (high - low)) / 2
  return [low - more, high + more] as const
}
export function boxAround(left: number, top: number, width: number, height: number, front: number): Box {
  const [[west, east], [north, south]] = [grown(left, left + width), grown(top, top + height)]
  return { left: west, right: east, top: north, bottom: south, front }
}

export function boxOf(pictures: Pictures, { sprite, x, y, flip }: Drawn, front = y): Box {
  const { at: [, , width, height], foot } = pictures.info(sprite)
  return boxAround(flip ? x + foot[0] + 1 - width : x - foot[0], y - foot[1], width, height, front)
}

// What lies flat has everybody on top of it
const UNDERFOOT = 0
export const boxesOf = (pictures: Pictures, things: readonly Thing[]) => things.map((thing) => boxOf(pictures, thing, FLAT.includes(thing) ? UNDERFOOT : thing.y))

const WIDTH_OF_BODY = 1.1
export const boxOfBody = (x: number, y: number, z: number, height: number) => boxAround(x - (height * WIDTH_OF_BODY) / 2, y - z - height, height * WIDTH_OF_BODY, height, y)

export const distanceTo = ({ left, right, top, bottom }: Box, x: number, y: number) => Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom))
