import { add, apply, move, multiply, rotate, scale, sub, unit, type V2, type V3 } from '../../kit/math.ts'
import { beats, toward } from '../../kit/poses.ts'
import { paint, smooth, wave, type Creature, type Material, type Pose, type Rig } from '../../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const curve = (points: V3[], steps: number): V3[] => points.slice(0, -1).flatMap((_, i) => count(steps).map((s): V3 => {
  const [a, b, c, d] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!]
  const t = s / steps
  const along = (k: 0 | 1 | 2) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
  return [along(0), along(1), along(2)]
})).concat([points.at(-1)!])

const copper = paint('#dd7b3e', { gloss: 0.5 })
const band = paint('#a8502c', { gloss: 0.4 })
const patina = paint('#58b89c', { grain: 0.12 })
const throat = paint('#ffe3b4', { gloss: 0.3 })
const fin = paint('#5fd3e6', { gloss: 0.3 })
const finPale = paint('#c4f6ff', { gloss: 0.4 })
const spark = paint('#7fe6ff', { glow: true })
const sparkHeart = paint('#f2feff', { glow: true })
const gullet = paint('#5c1f3a')
const porcelain = paint('#f6f1e4', { gloss: 0.6 })
const porcelainRim = paint('#2f8f86', { gloss: 0.5 })
const straw = paint('#f3d68c', {}, ([x, y]) => (Math.abs(((Math.hypot(x, y) * 9) % 1) - 0.5) < 0.16 ? strawLine : null))
const strawLine = paint('#d9b25e')
const ribbon = paint('#d8413f')
const tin = paint('#c9d3e2', { gloss: 0.6 })

interface Coil { loops: number; radius: number; pitch: number; center: V3; rot: V3; loose: number }
const [THICK, HEAD_END] = [0.118, 118]
// Wound from the tail to the head, axis along x before it is turned
const wind = ({ loops, radius, pitch, center, rot, loose }: Coil): V3[] => {
  const place = multiply(move(center), rotate(rot))
  const steps = Math.max(4, Math.round(loops * 20))
  return count(steps + 1).map((i) => {
    const t = i / steps
    const turned = ((HEAD_END + (1 - t) * loops * 360) * TAU) / 360
    const reach = radius * (1 + loose * Math.sin(turned * 1.6 + 1) * 0.5)
    return apply(place, [(0.5 - t) * pitch * loops + loose * Math.sin(turned * 0.9) * 0.16, Math.sin(turned) * reach, Math.cos(turned) * reach])
  })
}

const HOOK = smooth([[-0.05, 0], [0.05, 0], [0.07, 0.16], [0.02, 0.33], [-0.12, 0.4], [-0.26, 0.33], [-0.3, 0.18], [-0.38, 0.2], [-0.27, 0.04], [-0.2, 0.18], [-0.13, 0.28], [-0.05, 0.22], [-0.06, 0.1]], 2)
const BOLT: V2[] = [[0, 0], [0.1, 0.03], [0.04, 0.08], [0.13, 0.13]]
// Jumps wherever it touches itself
function arc(k: Rig, at: V3, out: V3, size: number, flip: number) {
  const side = unit([out[2], 0.2, -out[0]])
  const points = BOLT.map(([x, y]) => add(at, add(scale(out, y * size * 2.2), scale(side, (x - 0.05) * flip * size * 2.2))))
  k.tube(points, 0.034 * size, 0.024 * size, spark)
  k.ball(at, 0.06 * size, sparkHeart)
}
const STAR: V2[] = count(8).map((i) => [Math.sin((i / 8) * TAU) * (i % 2 ? 0.26 : 1), Math.cos((i / 8) * TAU) * (i % 2 ? 0.26 : 1)])
const twinkle = (k: Rig, pos: V3, size: number) => k.at({ pos, rot: [0, 34, 0], scale: size }, () => {
  k.plate(STAR, 0.1, spark, { round: 0.04 })
  k.ball([0, 0, 0], 0.3, sparkHeart)
})

// Nobody here had a hat
const hat = (k: Rig, at: V3) => k.at({ pos: at, rot: [10, 20, -14] }, () => {
  k.plate(count(18).map((i): V2 => [Math.cos((i / 18) * TAU) * 0.3, Math.sin((i / 18) * TAU) * 0.3]), 0.035, straw, { rot: [90, 0, 0], round: 0.02 })
  k.limb([0, 0.02, 0], [0, 0.14, 0], 0.165, 0.16, straw)
  k.ring([0, 0.05, 0], 0.17, 0.04, ribbon)
})
const insulator = (k: Rig, at: V3, out: V3) => {
  const spot = (reach: number) => add(at, scale(out, reach))
  k.limb(spot(0.06), spot(0.14), 0.1, 0.13, porcelain)
  k.limb(spot(0.19), spot(0.24), 0.105, 0.075, porcelain)
  k.ball(spot(0.31), 0.05, porcelainRim)
}

const EAR = smooth([[0, 0.05], [0.14, 0.16], [0.32, 0.3], [0.27, 0.12], [0.38, 0.06], [0.26, -0.02], [0.3, -0.14], [0.12, -0.08], [0, -0.05]], 3)
const earFin = paint('#5fd3e6', { gloss: 0.3 }, ([x, y]) => (Math.abs(((Math.atan2(y, x + 0.05) * 4.6 + 20.5) % 1) - 0.5) < 0.14 ? finPale : null))
const CREST = smooth([[-0.2, 0], [-0.3, 0.14], [-0.22, 0.13], [-0.18, 0.27], [-0.08, 0.17], [0, 0.26], [0.08, 0.13], [0.18, 0.14], [0.2, 0]], 2)

function head(k: Rig, p: Pose, open: number, tight: boolean) {
  k.soft(0.09, () => {
    k.ball([0, 0.02, -0.02], [0.32, 0.29, 0.33], copper)
    k.ball([0, -0.05, 0.27], [0.235, 0.165, 0.28], copper)
  })
  k.at({ pos: [0, -0.11, 0.08], rot: [open * 26, 0, 0] }, () => k.ball([0, -0.045, 0.17], [0.215, 0.1, 0.27], throat))
  if (open > 0.15) k.ball([0, -0.13, 0.34], [0.15, 0.04 + open * 0.07, 0.17], gullet)
  else k.line(count(9).map((i): V3 => { const t = i / 4 - 1; return [t * 0.24, -0.13 + Math.abs(t) ** 1.6 * (p.sad || p.hurt ? -0.05 : 0.12), 0.54 - t * t * 0.32] }), '#6a2a2c')
  k.at({ pos: [0, 0.24, -0.06], rot: [0, 90, 0] }, () => k.plate(CREST, 0.04, fin, { round: 0.02 }))
  const perk = p.joy * 26 + p.cast * 22 + p.special * 14 - p.sad * 46 - p.sleep * 30 - p.hurt * 24 - p.strike * 20
  k.both((side) => {
    k.at({ pos: [0.27, 0.05, -0.12], rot: [0, 34 + p.strike * 26, 20 + perk + wave(p, 7, side * 0.1)] }, () => k.plate(EAR, 0.035, earFin, { round: 0.02 }))
    k.eye([0.2, 0.13, 0.2], [0.56, 0.12, 1], [0.13, 0.155], { style: p.sad || p.rest ? 'calm' : tight ? 'angry' : 'bold', iris: '#1c9fd0', white: '#f8ffff', dark: '#12204a', look: [side * 0.1, p.sad || p.eat ? -0.6 : 0.1] })
    k.line([[0.06, 0.04, 0.53], [0.075, 0.04, 0.525]], '#6a2a2c', [0.2, 0.5, 1])
  })
  k.wear([0, 0.02, 0.02], 0.33)
}

// Winds itself up, and leaves an end hanging out
export const reelectric: Creature = {
  id: 'reelectric', size: 0.98, gait: 'drift', head: { at: [-0.34, 1.86, 0.3], r: 0.7 }, life: { nod: 0 },
  build(k, p) {
    const [rising, thrown] = beats(p)
    const flat = Math.max(p.sleep, p.rest)
    const spring = p.joy
    const radius = 0.56 - p.wind * 0.05 - spring * 0.1 + flat * 0.02 - p.strike * 0.04 - thrown * 0.06
    const coil: Coil = {
      loops: 3.92 - p.strike * 1 - rising * 1 - thrown * 2 + p.wind * 1 - flat * 1,
      radius, pitch: 0.232 + spring * 0.1 - p.wind * 0.02, loose: p.hurt * 0.3,
      center: [0, flat ? 0.4 : spring ? 0.72 + spring * 0.1 : radius + THICK, 0],
      rot: flat ? [0, 0, -90] : spring ? [8, 0, -90 + wave(p, 14)] : [0, -22, p.hurt * -8 + wave(p, 1.5)],
    }
    const wound = wind(coil)
    const [tailEnd, headEnd] = [wound[0]!, wound.at(-1)!]
    const [sway, bob] = [wave(p, 0.05, 0.1), wave(p, 0.04)]

    const face = flat
      ? ([p.sleep ? -0.16 : -0.24, 0.92 + bob * 0.4 + p.rest * 0.3, 0.3] as V3)
      : spring
        ? add(headEnd, [-0.1, 0.52, 0.34])
        : toward([-0.34, 1.96 + bob, 0.36], [p.wind, [-0.2, 1.62, -0.04]], [p.strike, [-0.66, 1.3, 0.94]], [p.cast, [-0.32, 2.08, 0.26]], [p.hurt, [0.02, 1.78, 0.02]],
          [p.eat, [-0.56, 0.86 - (p.eat === 1 ? 0.12 : 0), 0.86]], [p.sad, [-0.5, 0.98, 0.72]], [rising, [-0.32, 1.8, 0.34]], [thrown, [-0.2, 1.34, 0.52]])
    const neck: V3[] = flat
      ? [add(headEnd, [0.02, 0.1, 0.2]), add(face, [0.2, -0.16, -0.26])]
      : spring
        ? [add(headEnd, [0.06, 0.2, 0.06]), add(face, [0.02, -0.16, -0.24])]
        : [add(headEnd, [-0.09 - p.strike * 0.06, 0.16 - p.strike * 0.02, 0.22 + p.strike * 0.1]), add([0, 1, 2].map((i) => mix(headEnd[i]!, face[i]!, 0.6)) as V3, [-0.05, p.eat || p.sad ? 0.36 : 0.02, -0.1 + p.wind * -0.16]), add(face, [0.02, -0.12, -0.26])]

    const home: V3[] = [[0.52, 1.24, -0.42], [0.74, 1.3, -0.82], [0.88 + sway, 1.62, -0.98], [0.74 + sway * 1.6, 1.94 + bob, -0.92]]
    const limp: V3[] = [[0.5, 1.12, -0.3], [0.62, 0.72, -0.5], [0.66, 0.28, -0.6], [0.78, 0.12, -0.74]]
    const raised: V3[] = [[0.52, 1.42, -0.36], [0.72, 1.86, -0.52], [0.64 + sway, 2.24, -0.4], [0.36 + sway, 2.4, -0.2]]
    const streaming: V3[] = [[0.5, 1.12, -0.42], [0.7, 1.2, -0.76], [0.84, 1.42, -0.98], [0.94, 1.6, -1.14]]
    const cast: V3[] = [[0.62, 1.5, -0.44], [0.6, 2.14, -0.4], [0.16, 2.5, 0.02], [-0.52, 2.34, 0.5], [-0.8, 1.96, 0.68]]
    const shift = (path: V3[], goal: V3[], share: number) => path.map((point, i) => toward(point, [share, goal[i]!]))
    const tail: V3[] = thrown ? cast : flat ? [add(tailEnd, [0.12, -0.02, -0.26]), [0.52, 0.16, -0.62], [0.86, 0.12, -0.46], [1.0, 0.2 + bob, -0.2]]
      : spring ? [add(tailEnd, [0.2, -0.02, -0.12]), [0.72, 0.3, -0.4], [0.96, 0.52, -0.4], [0.9, 0.8 + sway, -0.3]]
        : shift(shift(shift(shift(home, raised, p.cast), streaming, p.strike), limp, Math.max(p.sad, p.eat * 0.3)), raised, rising * 0.7)
    const line = curve([...tail].reverse().concat([tailEnd]), 4).slice(0, -1)
    const body = [...line, ...wound, ...curve([headEnd, ...neck, face], 4).slice(1)]

    const roll = p.walk ? p.t * 20 : p.wind * 7 + p.strike * 13 + p.cast * 4
    const thickAt = (i: number) => (i < line.length ? mix(0.045, THICK, i / line.length) : i > body.length - 8 ? mix(THICK, 0.17, (i - body.length + 8) / 8) : THICK)
    // The live stretch of a wire that is proud of itself
    const live = (i: number) => k.skin && (i + Math.round(p.t * 60)) % 30 < 4
    const skinOf = (i: number): Material => (live(i) ? spark : k.skin && i % 23 < 5 ? patina : (i + Math.round(roll)) % 11 < 3 ? band : copper)
    body.slice(1).forEach((to, i) => k.limb(body[i]!, to, thickAt(i), thickAt(i + 1), skinOf(i)))
    ridge(k, body, line.length, wound.length, coil, thickAt)

    const [tip, before] = [body[0]!, body[1]!]
    const lean = (Math.atan2(tip[0] - before[0], tip[1] - before[1]) * -360) / TAU
    k.at({ pos: tip, rot: [0, 34, lean], scale: 0.95 }, () => k.plate(HOOK, 0.05, fin, { round: 0.025 }))
    if (thrown) hat(k, [tip[0] - 0.06, tip[1] - 0.44, tip[2] + 0.04])

    sparks(k, p, wound, coil, tip)
    if (k.skin) {
      const high = wound.filter((at) => at[1] - coil.center[1] > coil.radius * 0.55)
      for (const share of [0.08, 0.72]) {
        const at = high[Math.round((high.length - 1) * share)]!
        insulator(k, at, unit(sub(at, coil.center)))
      }
      insulator(k, line[Math.round(line.length * 0.62)]!, [0.1, 1, 0])
    }

    const open = p.strike * 0.9 + p.joy * 0.6 + p.cast * 0.5 + p.hurt * 0.3 + (p.eat && p.eat < 1 ? 0.6 : 0) + thrown * 0.6
    const turnBy = p.strike ? -8 : p.hurt * 14 + 6
    const nod = p.strike * 6 + p.sad * 26 + p.eat * 26 - p.hurt * 22 - p.joy * 16 - p.cast * 16 - thrown * 26 + p.sleep * 12 - rising * 10 + p.wind * 6
    if (p.eat === 1) k.box(add(face, [-0.06, -0.3, 0.34]), [0.09, 0.05, 0.09], 0.03, tin, [0, 20, 10])
    k.at({ pos: face, rot: [nod, turnBy, wave(p, 3, 0.2) + p.sleep * 10 + rising * 10], scale: 1.12 }, () => head(k, p, open, Boolean(p.wind || p.strike)))
  },
}

// A fin all along the outside
function ridge(k: Rig, body: V3[], lineEnd: number, turns: number, coil: Coil, thickAt: (i: number) => number) {
  body.slice(1, -3).forEach((to, i) => {
    const from = body[i]!
    const wrapped = i >= lineEnd && i < lineEnd + turns
    const out = wrapped ? unit(sub(from, coil.center)) : unit([0.2, i < lineEnd ? 0.7 : 0.35, -1])
    if (wrapped && Math.abs((i - lineEnd) % 20 - 10) < 11) return
    const lift = (at: V3, thick: number) => add(at, scale(out, thick * 0.92))
    k.limb(lift(from, thickAt(i)), lift(to, thickAt(i + 1)), 0.05, 0.05, i % 3 ? fin : finPale)
  })
}

function sparks(k: Rig, p: Pose, wound: V3[], coil: Coil, tip: V3) {
  if (p.sleep) return
  const strength = 1 + p.cast * 0.7 + p.wind * 0.5 + p.strike * 0.3 - p.sad * 0.5 - p.rest * 0.4
  const beat = Math.round(p.t * 6)
  // Never below, where it would look like feet
  const free = wound.filter((at) => at[1] - coil.center[1] > coil.radius * 0.2)
  const places = p.cast || p.wind || p.joy ? 6 : p.sad || p.rest ? 1 : 3
  for (const i of count(places)) {
    const at = free[Math.floor(((i * 0.618 + beat * 0.27 + 0.1) % 1) * free.length)]!
    const out = unit(sub(at, coil.center))
    arc(k, add(at, scale(out, THICK * 0.8)), out, strength, i % 2 ? 1 : -1)
  }
  if (!p.special && !p.sad && beat % 2 === 0) twinkle(k, add(tip, [0, 0.34, 0.06]), 0.13 * strength)
  if (p.strike === 1) for (const [x, y, z, size] of [[-0.8, 1.34, 1.36, 0.17], [-0.94, 0.98, 1.16, 0.11], [-0.7, 1.72, 1.1, 0.11]] as const) twinkle(k, [x, y, z], size)
}
