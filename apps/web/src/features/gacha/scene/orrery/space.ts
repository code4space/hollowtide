// The shape of the dome and its floor. The painting and the scene both count from here,
// in dots from the ground before the door
export type Dot = readonly [number, number]
export type V3 = readonly [x: number, y: number, z: number]

// Seen from a little above: x to the right, y up, z towards the player, from the middle of the floor
export const [LEANS, STANDS] = [0.34, 0.9404]
export const MIDDLE = 16
export const VIEWER: V3 = [0, LEANS, STANDS]
export const seenAt = ([x, y, z]: V3): Dot => [x, MIDDLE - y * STANDS + z * LEANS]

export const FLOOR = 172
export const DOME = { inner: 150, outer: 161, drum: 42 } as const

const TURN = Math.PI * 2
const hash = (a: number, b: number) => {
  let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// A galaxy of four arms, laid from small stones
export const ARMS = 4
export const CORE = 0.12
export const ENDS = 0.9
const [WINDS, LEADS] = [0.4, 0.35]

export interface Tessera {
  arm: number
  // From the middle to the end of its arm
  along: number
  // 1 in the middle of the arm, 0 at its edge
  across: number
  // Every stone has its own
  luck: number
}
export interface Laid { reach: number; angle: number; stone: Tessera | null }

export function laidAt(x: number, y: number): Laid {
  const [u, v] = [x / FLOOR, (y - MIDDLE) / (FLOOR * LEANS)]
  const reach = Math.hypot(u, v)
  const angle = Math.atan2(v, u)
  if (reach > ENDS) return { reach, angle, stone: null }
  const along = Math.max(0, (reach - CORE) / (ENDS - CORE))
  const turned = angle / TURN - LEADS - Math.log(Math.max(reach, 0.05) / ENDS) * WINDS + 8
  const phase = (turned * ARMS) % ARMS
  const arm = Math.floor(phase)
  const off = Math.abs(phase - arm - 0.5) * 2
  // Two arms are broad, two are thin
  const wide = (arm % 2 ? 0.34 : 0.56) * (1 - along ** 3 * 0.72)
  const luck = hash(Math.floor(reach * 46) + arm * 97, Math.floor(turned * 120))
  if (reach < CORE) return { reach, angle, stone: { arm, along: 0, across: 1, luck } }
  if (off < wide) return { reach, angle, stone: { arm, along, across: 1 - off / wide, luck } }
  // Loose stars beside the arms
  const loose = off < wide + 0.3 && hash(Math.floor(u * 86), Math.floor(v * 40) + 300) > 0.93
  return { reach, angle, stone: loose ? { arm, along, across: 0.3, luck } : null }
}
