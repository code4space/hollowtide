import type { Point } from '../../elements'
import type { Brush } from '../brush'
import { ease, luck, range, span, type Kit } from '../kit'

// Set pieces of the arrivals

// Nothing shows below this line
export function above(b: Brush, line: number, draw: () => void) {
  b.ctx.save()
  b.ctx.beginPath()
  b.ctx.rect(0, 0, b.width, Math.round(line))
  b.ctx.clip()
  draw()
  b.ctx.restore()
}

// 1 when the caster stands in the middle of the stage itself
export const besides = ({ me, width }: Kit) => (Math.abs(me.x - width / 2) < 90 ? 1 : 0)

// Jumps from step to step, with a small overshoot. Marks are seconds
export const stepped = (t: number, marks: readonly number[], lasts = 0.12) => marks.reduce((sum, at) => sum + ease.back(span(t, at, at + lasts)), 0)
// How much it still wobbles after the last mark
export const wobble = (t: number, marks: readonly number[], speed = 34, calm = 9) => {
  const last = marks.filter((at) => t >= at).at(-1)
  return last === undefined ? 0 : Math.sin((t - last) * speed) * Math.exp(-(t - last) * calm)
}

const LOOPS = 13
// A tangle of bad thoughts. Never holds still
export function scribble(b: Brush, { x, y }: Point, wide: number, tall: number, seconds: number, colors: readonly string[], seed = 0) {
  const beat = Math.floor(seconds * 9)
  colors.forEach((color, layer) => b.stroke(range(LOOPS * 8).map((i) => {
    // There and back again, always in circles
    const [along, angle] = [Math.sin((i / (LOOPS * 8)) * Math.PI * 3 + layer * 2.1 + seed), i * 0.78]
    const ring = (0.5 + luck(Math.floor(i / 8) + layer * 30 + beat) * 0.6) * tall * Math.sqrt(1.1 - along * along)
    return { x: x + along * wide * 0.8 + Math.cos(angle) * Math.min(ring * 1.3, wide * 0.4), y: y + Math.sin(angle) * ring }
  }), color, layer === 0 ? 3 : 2))
}

// Says what there is to say
export function bubble(b: Brush, { x, y }: Point, size: number, dots: number) {
  if (size < 0.2) return
  const [w, h] = [Math.round(15 * size), Math.round(9 * size)]
  for (const [more, color] of [[1, '#1b1433'], [0, '#fffaf0']] as const) {
    b.rect(x - w + 2 - more, y - h - more, (w - 2 + more) * 2, (h + more) * 2, color)
    b.rect(x - w - more, y - h + 2 - more, (w + more) * 2, (h - 2 + more) * 2, color)
    b.poly([{ x: x - 5 - more, y: y + h - 1 }, { x: x + 4 + more, y: y + h - 1 }, { x: x - 3, y: y + h + 6 + more * 2 }], color)
  }
  range(dots).forEach((i) => b.rect(x - 9 + i * 7, y - 2, 4, 4, '#1b1433'))
}

// Sleep, one letter at a time
export function snore(b: Brush, { x, y }: Point, way: number, seconds: number, { count = 3, size = 5, color = '#dff3ff', every = 0.3 }: { count?: number; size?: number; color?: string; every?: number } = {}) {
  range(count).forEach((i) => {
    const k = (seconds / (every * count) + i / count) % 1
    if (seconds < i * every * 0.6) return
    const [far, big] = [k * 34, size * (0.6 + k * 0.9)]
    const spot = { x: x + way * (far * 0.7 + Math.sin(k * 7) * 3), y: y - far }
    const z = [{ x: spot.x - big, y: spot.y - big }, { x: spot.x + big, y: spot.y - big }, { x: spot.x - big, y: spot.y + big }, { x: spot.x + big, y: spot.y + big }]
    b.stroke(z.map((at) => ({ x: at.x + 1, y: at.y + 1 })), '#1b1433', 2, 2, 1 - k)
    b.stroke(z, color, 2, 2, 1 - k)
  })
}

// One wing, feather by feather. Angles in turns, 0.25 is straight up
export function wing(b: Brush, root: Point, reach: number, [from, to]: readonly [number, number], way: number, colors: readonly string[], alpha = 1) {
  if (reach < 4) return
  const [light, mid, dark] = colors as [string, string, string]
  const turn = (share: number) => (from + (to - from) * share) * Math.PI * 2
  // Along the arm, the longest at the hand
  const arm = (share: number): Point => ({ x: root.x + Math.cos(turn(0.8)) * way * reach * 0.42 * share, y: root.y - Math.sin(turn(0.8)) * reach * 0.42 * share })
  for (const [feathers, size, wide] of [[11, 1, 0.075], [8, 0.52, 0.12]] as const) range(feathers).forEach((i) => {
    const share = i / (feathers - 1)
    const [foot, angle, long] = [arm(share), turn(share), reach * size * (0.4 + 0.24 * share)]
    const [cos, sin] = [Math.cos(angle) * way, -Math.sin(angle)]
    const at = (far: number, off: number) => ({ x: foot.x + cos * far * long - sin * off * long, y: foot.y + sin * far * long + cos * off * long })
    const outline = (more: number) => [at(0, -wide * 0.5 - more), at(0.6, -wide - more), at(0.9, -wide * 0.86 - more), at(1 + more, 0), at(0.9, wide * 0.86 + more), at(0.6, wide + more), at(0, wide * 0.5 + more)]
    b.poly(outline(0.03), dark, alpha)
    b.poly(outline(0), i % 2 ? light : mid, alpha)
    b.stroke([at(0.1, 0), at(0.86, 0)], i % 2 ? mid : light, 1, 1, alpha)
  })
  b.stroke([root, arm(0.5), arm(1.06)], light, Math.max(3, reach * 0.09), Math.max(2, reach * 0.05), alpha)
}
