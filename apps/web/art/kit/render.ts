import { hex, type RGB } from './color.ts'
import { enliven, mannerOf, posture, studyLegs, type Build } from './living.ts'
import { add, apply, clamp, dot, invert, mix, move, multiply, rotate, scale, stretch, turn, unit, type M34, type V3 } from './math.ts'
import type { Layer, Outfit } from './outfit.ts'
import { Canvas } from './png.ts'
import { swiftSearch, type Search } from './swift.ts'
import { Rig, STILL, type Creature, type Eye, type Gait, type Material, type Pose, type Prim } from './rig.ts'

const LIGHT = unit([-0.55, 0.8, 0.62])
const HALF = unit(add(LIGHT, [0, 0, 1]))
const YAW = { front: -34, back: 146 }
const PITCH = 12
const TONE_STEPS = [0.2, 0.36, 0.53, 0.8, 0.94]
const INK = hex('#140d2a')
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

export interface Ready { prim: Prim; inverse: M34; factor: number; box: [number, number, number, number, number, number] }
interface Hit { depth: number; tone: number; material: Material; prim: number; casts: Cast[] }
interface Cast { color: RGB; share: number }
// Light from one side or from one spot, in the space of the picture. Strongest of all when amount is 1
export interface Lamp { color: RGB; amount: number; from?: V3; at?: V3; reach?: number; above?: number }
export interface Shot {
  view: M34; zoom: number; centerX: number; baseline: number; width: number; height: number
  // For sculptures of hundreds of parts. A pixel here and there may differ
  swift?: boolean
  lamps?: Lamp[]
}

// Leans and squashes the whole body, so every creature reacts
function bodyMotion(pose: Pose, gait?: Gait): M34 {
  const life = posture(pose, gait)
  const lean = pose.strike * 16 - pose.wind * 9 - pose.hurt * 14 + life.lean
  const squash = pose.breath * 0.025 - pose.wind * 0.05 + pose.strike * 0.03 + pose.cast * 0.04 - pose.hurt * 0.05 + life.squash
  return multiply(move([0, life.lift, 0]), multiply(rotate([lean, 0, life.roll]), stretch([1 - squash * 0.6, 1 + squash, 1 - squash * 0.6])))
}
export const viewOf = (pose: Pose, yaw = YAW[pose.view], gait?: Gait) => multiply(multiply(rotate([PITCH, 0, 0]), rotate([0, yaw, 0])), bodyMotion(pose, gait))

type Span = (x: number, y: number, z?: number) => number
const measured = (span: Span) => ({ shape }: Prim, [x, y, z]: V3): number => {
  switch (shape.kind) {
    case 'ball': {
      const [a, b, c] = shape.r
      const k0 = span(x / a, y / b, z / c)
      const k1 = span(x / (a * a), y / (b * b), z / (c * c))
      return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1
    }
    case 'limb': {
      const t = clamp(y / (shape.length || 1))
      return span(x, y - t * shape.length, z) - mix(shape.ra, shape.rb, t)
    }
    case 'box': {
      const [qx, qy, qz] = [Math.abs(x) - shape.half[0] + shape.round, Math.abs(y) - shape.half[1] + shape.round, Math.abs(z) - shape.half[2] + shape.round]
      return span(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - shape.round
    }
    case 'ring': return span(span(x, z) - shape.radius, y) - shape.tube
    case 'plate': {
      const { points } = shape
      let best = Infinity
      let sign = 1
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[i]!
        const [bx, by] = points[j]!
        const [ex, ey, wx, wy] = [bx - ax, by - ay, x - ax, y - ay]
        const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1))
        best = Math.min(best, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        if (ay > y !== by > y && x < (ex * wy) / ey + ax) sign = -sign
      }
      const flat = sign * Math.sqrt(best)
      const thick = Math.abs(z) - shape.half
      return Math.min(Math.max(flat, thick), 0) + span(Math.max(flat, 0), Math.max(thick, 0)) - shape.round
    }
  }
}

// Ten times slower than a root, but every finished picture was made with it
const distance = measured((x, y, z = 0) => Math.hypot(x, y, z))
export const swiftDistance = measured((x, y, z = 0) => Math.sqrt(x * x + y * y + z * z))

function extents({ shape, blend }: Prim, m: M34): Ready['box'] {
  const corners = (points: V3[], pad: number): Ready['box'] => {
    const moved = points.map((p) => apply(m, p))
    const size = Math.cbrt(Math.abs(det(m))) * pad + blend
    const range = (axis: 0 | 1 | 2) => [Math.min(...moved.map((p) => p[axis])) - size, Math.max(...moved.map((p) => p[axis])) + size] as const
    return [...range(0), ...range(1), ...range(2)] as unknown as Ready['box']
  }
  if (shape.kind === 'ball') {
    const half = [0, 1, 2].map((row) => Math.hypot(m[row * 4]! * shape.r[0], m[row * 4 + 1]! * shape.r[1], m[row * 4 + 2]! * shape.r[2]) + blend)
    return [m[3]! - half[0]!, m[3]! + half[0]!, m[7]! - half[1]!, m[7]! + half[1]!, m[11]! - half[2]!, m[11]! + half[2]!]
  }
  if (shape.kind === 'limb') return corners([[0, 0, 0], [0, shape.length, 0]], Math.max(shape.ra, shape.rb))
  if (shape.kind === 'plate') return corners(shape.points.map(([x, y]) => [x, y, 0]), shape.half + shape.round)
  const [a, b, c] = shape.kind === 'box' ? shape.half : [shape.radius, 0, shape.radius]
  const signs = [-1, 1]
  return corners(signs.flatMap((x) => signs.flatMap((y) => signs.map((z): V3 => [x * a, y * b, z * c]))), shape.kind === 'ring' ? shape.tube : 0)
}
const det = (m: M34) => m[0]! * (m[5]! * m[10]! - m[6]! * m[9]!) - m[1]! * (m[4]! * m[10]! - m[6]! * m[8]!) + m[2]! * (m[4]! * m[9]! - m[5]! * m[8]!)

const localMark = ({ shape }: Prim, p: V3): V3 =>
  shape.kind === 'ball' ? [p[0] / shape.r[0], p[1] / shape.r[1], p[2] / shape.r[2]]
    : shape.kind === 'limb' ? [p[0] / shape.ra, p[1] / (shape.length || 1), p[2] / shape.ra]
      : shape.kind === 'box' ? [p[0] / shape.half[0], p[1] / shape.half[1], p[2] / shape.half[2]] : p

export function bounds(rig: Rig, view: M34) {
  const boxes = rig.prims.map((prim) => extents({ ...prim, blend: 0 }, multiply(view, prim.matrix)))
  const edge = (index: number, pick: typeof Math.min) => pick(...boxes.map((box) => box[index]!))
  return { left: edge(0, Math.min), right: edge(1, Math.max), bottom: edge(2, Math.min), top: edge(3, Math.max) }
}

const plainSearch = (ready: Ready[]): Search => {
  const near: Search['near'] = (list, p) => {
    let best = Infinity
    let index = -1
    let closest = Infinity
    const groups = new Map<number, number>()
    for (const item of list) {
      const d = distance(item.prim, apply(item.inverse, p)) * item.factor
      if (d < closest) { closest = d; index = ready.indexOf(item) }
      const { group, blend } = item.prim
      const before = groups.get(group)
      if (before === undefined || !blend) groups.set(group, Math.min(before ?? Infinity, d))
      else {
        const h = Math.max(blend - Math.abs(before - d), 0) / blend
        groups.set(group, Math.min(before, d) - h * h * blend * 0.25)
      }
    }
    for (const d of groups.values()) best = Math.min(best, d)
    return { d: best, index }
  }
  return { near, around: (p) => near(ready, p).d }
}

// The worn layer is drawn alone, but still hides behind the body
export function render(rig: Rig, shot: Shot, blink = false, layer: Layer = 'body'): Canvas {
  const shows = ({ worn }: { worn: boolean }) => layer === 'body' || worn
  const { view, zoom, width, height, centerX, baseline } = shot
  const ready: Ready[] = rig.prims.map((prim) => {
    const matrix = multiply(view, prim.matrix)
    return { prim, inverse: invert(matrix), factor: Math.cbrt(Math.abs(det(matrix))), box: extents(prim, matrix) }
  })
  const { near, around: nearest } = shot.swift ? swiftSearch(ready) : plainSearch(ready)

  const hits: (Hit | null)[] = Array.from({ length: width * height }, () => null)
  const far = Math.min(...ready.map(({ box }) => box[4]))
  let row: Ready[] = []
  for (let py = 0; py < height; py++) for (let px = 0; px < width; px++) {
    const x = (px + 0.5 - centerX) / zoom
    const y = (baseline - py - 0.5) / zoom
    if (!px) row = ready.filter(({ box }) => y >= box[2] && y <= box[3])
    const list = row.filter(({ box }) => x >= box[0] && x <= box[1])
    if (!list.length) continue
    let z = Math.max(...list.map(({ box }) => box[5])) + 0.01
    let found = -1
    for (let step = 0; step < 90 && z > far - 0.1; step++) {
      const { d, index } = near(list, [x, y, z])
      if (d < 0.004) { found = index; break }
      z -= Math.max(d * 0.8, 0.004)
    }
    if (found < 0) continue
    const point: V3 = [x, y, z]
    const e = 0.012
    const at = (dx: number, dy: number, dz: number) => near(list, [x + dx, y + dy, z + dz]).d
    const normal = unit([at(e, 0, 0) - at(-e, 0, 0), at(0, e, 0) - at(0, -e, 0), at(0, 0, e) - at(0, 0, -e)])
    const { prim, inverse } = ready[found]!
    const material = prim.material.mark?.(localMark(prim, apply(inverse, point))) ?? prim.material
    hits[py * width + px] = { depth: z, tone: material.glow ? glowTone(normal) : toneAt(point, normal, material, px, py), material, prim: found, casts: material.glow ? [] : castOn(point, normal) }
  }

  function toneAt(point: V3, normal: V3, material: Material, px: number, py: number): number {
    const reach = 0.16
    const probe = add(point, scale(normal, reach))
    const open = clamp(nearest(probe) / reach)
    let lit = 1
    for (let t = 0.08, step = 0; step < 14 && t < 1.1; step++) {
      const d = nearest(add(add(point, scale(normal, 0.03)), scale(LIGHT, t)))
      if (d < 0.006) { lit = 0; break }
      t += Math.max(d, 0.05)
    }
    const shine = material.gloss && dot(normal, HALF) ** 40 > 1 - material.gloss
    if (shine && lit) return 5
    const grain = material.grain * (BAYER[(py % 4) * 4 + (px % 4)]! / 15 - 0.5)
    const value = (dot(normal, LIGHT) * 0.5 + 0.5) * mix(0.62, 1, open) * (lit ? 1 : 0.7) + grain
    return TONE_STEPS.filter((step) => value > step).length
  }

  function castOn(point: V3, normal: V3): Cast[] {
    return (shot.lamps ?? []).flatMap(({ color, amount, from, at, reach = 1, above = 0.5 }) => {
      const way = at ? add(at, scale(point, -1)) : from!
      const [far, facing] = [at ? Math.hypot(...way) / reach : 0, dot(normal, unit(way))]
      if (far > 1 || facing < above || nearest(add(point, scale(unit(way), 0.3))) < 0.12) return []
      return [{ color, share: amount * (at ? Math.ceil((1 - far) * (0.4 + facing * 0.6) * 3) / 3 : facing > (above + 1) / 2 ? 1 : 0.6) }]
    })
  }

  const canvas = new Canvas(width, height)
  const cell = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? null : hits[y * width + x]!)
  const around = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const hit = cell(x, y)
    if (hit) {
      if (!shows(rig.prims[hit.prim]!)) continue
      const covered = around.some(([dx, dy]) => {
        const other = cell(x + dx, y + dy)
        return other && other.prim !== hit.prim && (other.depth - hit.depth) * zoom > 4.5
      })
      const tone = hit.material.tones[covered && !hit.material.glow ? 0 : hit.tone]!
      canvas.set(x, y, covered ? tone : hit.casts.reduce<RGB>((under, { color, share }) => under.map((c, i) => Math.round(mix(c, color[i]!, share))) as RGB, tone))
      continue
    }
    const edges = around.map(([dx, dy]) => cell(x + dx, y + dy)).filter((other) => other !== null && shows(rig.prims[other.prim]!)) as Hit[]
    if (edges.length) canvas.set(x, y, edges[0]!.material.tones[0]!.map((c, i) => mix(c, INK[i]!, 0.62)))
  }

  const project = (p: V3): V3 => {
    const [x, y, z] = apply(view, p)
    return [centerX + x * zoom, baseline - y * zoom, z]
  }
  const seen = (x: number, y: number, z: number, slack: number) => {
    const hit = cell(Math.floor(x), Math.floor(y))
    return hit !== null && hit.depth - z < slack
  }
  for (const mark of rig.marks.filter(shows)) if (turn(view, mark.normal)[2] > -0.05) {
    for (let i = 0; i + 1 < mark.points.length; i++) {
      const [a, b] = [project(mark.points[i]!), project(mark.points[i + 1]!)]
      const steps = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) + 1
      for (let s = 0; s <= steps; s++) {
        const [x, y, z] = [0, 1, 2].map((k) => mix(a[k]!, b[k]!, s / steps)) as V3
        for (let w = 0; w < mark.width; w++) if (seen(x, y + w, z, 0.16)) canvas.set(Math.floor(x), Math.floor(y + w), mark.color)
      }
    }
  }
  for (const eye of rig.eyes.filter(shows)) drawEye(eye)
  return canvas

  function drawEye(eye: Eye) {
    const right = turn(view, eye.right)
    const up = turn(view, eye.up)
    const facing = unit([right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]])[2]
    if (facing < 0.12) return
    const [cx, cy, cz] = project(eye.at)
    // Keeps far eyes at least two pixels wide
    const widen = Math.max(1, 1.5 / Math.max(0.01, Math.abs(right[0]) * zoom))
    const [ax, ay, bx, by] = [right[0] * zoom * widen, -right[1] * zoom, up[0] * zoom, -up[1] * zoom]
    const area = ax * by - ay * bx
    if (Math.abs(area) < 0.5) return
    const reach = Math.ceil(Math.max(Math.abs(ax) + Math.abs(bx), Math.abs(ay) + Math.abs(by))) + 1
    for (let py = Math.floor(cy) - reach; py <= cy + reach; py++) for (let px = Math.floor(cx) - reach; px <= cx + reach; px++) {
      const [dx, dy] = [px + 0.5 - cx, py + 0.5 - cy]
      const u = (dx * by - dy * bx) / area
      const v = (dy * ax - dx * ay) / area
      const color = eyeColor(eye, u, v, blink)
      if (color && seen(px, py, cz, 0.3)) canvas.set(px, py, color)
    }
  }
}

const glowTone = (normal: V3) => (normal[2] > 0.85 ? 5 : normal[2] > 0.6 ? 4 : normal[2] > 0.3 ? 3 : 2)

function eyeColor({ style, iris, white, dark, look }: Eye, u: number, v: number, blink: boolean): RGB | null {
  const r = u * u + v * v
  if (blink && style !== 'glow' && style !== 'hollow') return Math.abs(v + 0.15 - u * u * 0.25) < 0.24 && Math.abs(u) < 0.95 ? dark : null
  if (r > 1.02) return null
  if (style === 'dot') return (u + 0.35) ** 2 + (v - 0.4) ** 2 < 0.13 ? white : dark
  if (style === 'glow') return r < 0.4 ? white : iris
  if (style === 'hollow') return r < 0.16 ? iris : dark
  const lid = { round: 2, bold: 2, angry: 0.42 + u * 0.62, calm: 0.42, sleepy: 0.08, sly: 0.3 - u * 0.42 }[style]
  if (v > lid + 0.3) return null
  if (v > lid - 0.12) return dark
  if (v > 0.62 && r > 0.72) return dark
  const [px, py] = [u - look[0] * 0.4 + 0.02, v - look[1] * 0.4 + 0.04]
  const reach = style === 'bold' ? 0.82 : 0.6
  if ((u + 0.32) ** 2 + (v - 0.38) ** 2 < 0.075) return white
  if (px * px + py * py * 0.75 < reach * reach * 0.36) return dark
  if (px * px + py * py * 0.75 < reach * reach) return iris
  return white
}

export const FRAME = 96
const IDLE = 6
const breathing = Array.from({ length: IDLE }, (_, i): Partial<Pose> => ({ t: i / IDLE, breath: Math.sin((i / IDLE) * Math.PI * 2) }))
// Column order is shared with the battle screen
export const FRAMES: Partial<Pose>[] = [...breathing, { t: 0.1, blink: true }, { wind: 1 }, { strike: 0.6 }, { strike: 1 }, { cast: 1 }, { hurt: 1, blink: true }]

// Moments outside of a fight, in a sheet of their own that shares its scale with the first
export const LIFE: Partial<Pose>[] = [
  ...[0, 0.25, 0.5, 0.75].map((t): Partial<Pose> => ({ walk: 1, t })),
  { sleep: 1, blink: true, breath: -0.6 }, { sleep: 1, blink: true, breath: 0.9, t: 0.5 },
  { eat: 0.35, t: 0.1 }, { eat: 1, t: 0.2, blink: true },
  { joy: 1, cast: 0.35, t: 0.2 }, { joy: 0.6, t: 0.6, blink: true },
  { sad: 1, hurt: 0.35 }, { rest: 1, t: 0.3 },
  { special: 0.5, t: 0.2 }, { special: 1, t: 0.35 },
]
// Stands in until a sculpture has a move of its own
const BORROWED: Record<number, Partial<Pose>> = { 0.5: { wind: 0.7, t: 0.2 }, 1: { cast: 1, strike: 0.25, t: 0.35 } }

export interface Wardrobe { outfit?: Outfit; skin?: boolean; layer?: Layer }

// Worked out once for each creature
function remembered<T>(work: (creature: Creature) => T) {
  const known = new WeakMap<Creature, T>()
  return (creature: Creature): T => {
    if (!known.has(creature)) known.set(creature, work(creature))
    return known.get(creature)!
  }
}

const buildOf = remembered((creature): Build => studyLegs(raw(creature, STILL)))
function raw(creature: Creature, pose: Pose, { outfit, skin, layer }: Wardrobe = {}) {
  const wear = layer === 'worn' ? outfit?.wear : undefined
  const rig = new Rig({ swap: skin ? outfit?.skin ?? {} : undefined, worn: wear && ((k) => wear(k, pose)) })
  creature.build(rig, pose)
  if (!rig.head) rig.wear(creature.head.at, creature.head.r * 0.72)
  return rig
}
const shape = (rig: Rig) => JSON.stringify([rig.prims.map(({ matrix }) => matrix.map((value) => value.toFixed(4))), rig.eyes.map(({ at }) => at)])
export const hasOwnMove = (creature: Creature) => shape(raw(creature, { ...STILL, special: 1 })) !== shape(raw(creature, STILL))

const sculpt = (creature: Creature, pose: Pose, wardrobe?: Wardrobe) => {
  const rig = raw(creature, pose, wardrobe)
  enliven(rig, creature, pose, buildOf(creature))
  return rig
}
const posesOf = (frames: Partial<Pose>[], view: Pose['view']) => frames.map((frame): Pose => ({ ...STILL, ...frame, view }))

interface Fit { zoom: number; spots: { centerX: number; baseline: number }[] }
const VIEWS = ['front', 'back'] as const
// Set by the fighting frames of the plain body, so nothing ever changes size
const fitOf = remembered((creature): Fit => {
  const shots = VIEWS.map((view) => {
    const boxes = posesOf(FRAMES, view).map((pose) => bounds(sculpt(creature, pose), viewOf(pose)))
    return {
      left: Math.min(...boxes.map((b) => b.left)), right: Math.max(...boxes.map((b) => b.right)),
      bottom: Math.min(0, ...boxes.map((b) => b.bottom)), top: Math.max(...boxes.map((b) => b.top)),
    }
  })
  const room = (FRAME - 4) * creature.size
  const zoom = Math.min(...shots.map((shot) => Math.min((FRAME - 4) / (shot.right - shot.left), room / (shot.top - shot.bottom), (room * 1.15) / (shot.right - shot.left))))
  return { zoom, spots: shots.map((shot) => ({ centerX: FRAME / 2 - ((shot.left + shot.right) / 2) * zoom, baseline: FRAME - 3 + shot.bottom * zoom })) }
})

interface Room { width: number; height: number; margin: number }
const CELL: Room = { width: FRAME, height: FRAME, margin: 0 }

const poseIn = (frame: Partial<Pose>, row: number): Pose => ({ ...STILL, ...frame, view: VIEWS[row]! })
const seenAs = (creature: Creature, pose: Pose) => viewOf(pose, YAW[pose.view], mannerOf(creature).gait)

function drawFrame(creature: Creature, frame: Partial<Pose>, row: number, wardrobe: Wardrobe = {}, { width, height, margin }: Room = CELL): Canvas {
  const { zoom, spots } = fitOf(creature)
  const { centerX, baseline } = spots[row]!
  const pose = poseIn(frame, row)
  return render(sculpt(creature, pose, wardrobe), { view: seenAs(creature, pose), zoom, width, height, centerX: centerX + margin, baseline: baseline + margin }, pose.blink, wardrobe.layer)
}
function drawSheet(creature: Creature, frames: Partial<Pose>[], wardrobe?: Wardrobe): Canvas {
  const sheet = new Canvas(FRAME * frames.length, FRAME * VIEWS.length)
  VIEWS.forEach((_, row) => frames.forEach((frame, column) => sheet.paste(drawFrame(creature, frame, row, wardrobe), column * FRAME, row * FRAME)))
  return sheet
}
export const renderSheet = (creature: Creature, wardrobe?: Wardrobe) => drawSheet(creature, FRAMES, wardrobe)

const WIDER: Room = { width: FRAME + 2, height: FRAME + 2, margin: 1 }
function isSurelyInside(creature: Creature, frame: Partial<Pose>, row: number): boolean {
  const { zoom, spots } = fitOf(creature)
  const { centerX, baseline } = spots[row]!
  const pose = poseIn(frame, row)
  const { left, right, top, bottom } = bounds(sculpt(creature, pose), seenAs(creature, pose))
  return centerX + left * zoom > 0 && centerX + right * zoom < FRAME && baseline - top * zoom > 0 && baseline - bottom * zoom < FRAME
}

// Looks one pixel past every edge
function isCut(creature: Creature, frame: Partial<Pose>, row: number): boolean {
  if (isSurelyInside(creature, frame, row)) return false
  const image = drawFrame(creature, frame, row, {}, WIDER)
  const last = FRAME + 1
  return Array.from({ length: FRAME + 2 }, (_, i) => i).some((i) => [[i, 0], [i, last], [0, i], [last, i]].some(([x, y]) => image.get(x!, y!)[3] > 0))
}

const GENTLER = [1, 0.8, 0.6, 0.4, 0.2, 0]
const gentle = ({ t, breath, blink, ...moves }: Partial<Pose>, share: number): Partial<Pose> =>
  ({ t, breath, blink, ...Object.fromEntries(Object.entries(moves).map(([name, value]) => [name, Number(value) * share])) })
const defined = (frame: Partial<Pose>) => Object.fromEntries(Object.entries(frame).filter(([, value]) => value !== undefined)) as Partial<Pose>

// What would leave the frame is done with less force, all frames of an act alike
const lifeOf = remembered((creature): Partial<Pose>[] => {
  const wanted = hasOwnMove(creature) ? LIFE : LIFE.map((frame) => BORROWED[frame.special ?? 0] ?? frame)
  const acts = LIFE.map((frame) => Object.keys(frame)[0]!)
  const shares = Object.fromEntries([...new Set(acts)].map((act) => {
    const own = wanted.filter((_, column) => acts[column] === act)
    return [act, GENTLER.find((share) => own.every((frame) => VIEWS.every((_, row) => !isCut(creature, defined(gentle(frame, share)), row))))!]
  }))
  return wanted.map((frame, column) => defined(gentle(frame, shares[acts[column]!]!)))
})
export const renderLife = (creature: Creature, wardrobe?: Wardrobe) => drawSheet(creature, lifeOf(creature), wardrobe)

// A single larger still for cards
export function renderPortrait(creature: Creature, size: number, wardrobe: Wardrobe = {}): Canvas {
  const view = viewOf(STILL)
  const box = bounds(sculpt(creature, STILL), view)
  const zoom = Math.min((size - 8) / (box.right - box.left), (size - 8) / (box.top - box.bottom))
  return render(sculpt(creature, STILL, wardrobe), {
    view, zoom, width: size, height: size, centerX: size / 2 - ((box.left + box.right) / 2) * zoom, baseline: size / 2 + ((box.top + box.bottom) / 2) * zoom,
  }, false, wardrobe.layer)
}

export function renderIcon(creature: Creature, size: number, wardrobe: Wardrobe = {}): Canvas {
  const view = viewOf(STILL)
  const [x, y] = apply(view, creature.head.at)
  const zoom = size / 2 / creature.head.r
  return render(sculpt(creature, STILL, wardrobe), { view, zoom, width: size, height: size, centerX: size / 2 - x * zoom, baseline: size / 2 + y * zoom }, false, wardrobe.layer)
}
