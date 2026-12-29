import { add, scale, unit, type V2, type V3 } from '../kit/math.ts'
import { around, beats, toward } from '../kit/poses.ts'
import { paint, smooth, wave, type Creature, type EyeStyle, type Material, type Pose, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
// Open curve through every point
const curve = (points: V3[], parts = 4): V3[] => points.slice(0, -1).flatMap((_, i) => steps(parts).slice(0, -1).map((t): V3 => {
  const [a, b, c, d] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!]
  const on = (k: 0 | 1 | 2) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
  return [on(0), on(1), on(2)]
})).concat([points.at(-1)!])
// Cold comes in fits, never all the time
const shiver = (p: Pose, amount: number) => (p.t > 0.45 && p.t < 0.95 && !p.sleep ? Math.cos(p.t * TAU * 3) * amount : 0)

const frosty = { shade: '#2f4f9c', contrast: 1.1 }
const rime = paint('#f4fbff', frosty)
const scaleBlue = paint('#7cc7dc', { ...frosty, gloss: 0.25 })
const scaleHead = paint('#7cc7dc', { ...frosty, gloss: 0.25 }, ([x, y, z]) => (y > 0.7 + Math.sin(x * 7 + z * 5) * 0.08 ? rime : y < -0.34 ? belly : null))
const snout = paint('#7cc7dc', { ...frosty, gloss: 0.25 }, ([x, y, z]) => (y < -0.3 ? belly : z > 0.66 && y > -0.12 && Math.abs(x) < 0.62 ? coldNose : null))
const scaleDeep = paint('#4f93bd', { ...frosty, gloss: 0.2 })
const belly = paint('#e9f7ee', frosty)
const coldNose = paint('#2f5fd0', { gloss: 0.6 })
const flushed = paint('#f28fae')
const tongue = paint('#e2476f')
const gullet = paint('#8a2450')
const icy = paint('#8fdcf2', { gloss: 0.55, contrast: 1.2, shade: '#2f6fb0' }, ([, y]) => (y > 0.72 ? venomTip : y < 0.16 ? rime : null))
const venomTip = paint('#c8f26a', { gloss: 0.4 })
const breath = paint('#e3f6ff', { shade: '#5f8fd0', contrast: 0.9 })

const WOOL = { grain: 0.1, shade: '#3a1450' }
const mulberry = paint('#a63c82', WOOL)
const mustard = paint('#f0b43c', WOOL)
const oatWool = paint('#fbeed8', WOOL)
const purl = paint('#7d2a68', WOOL)
// Stripes go round with the scarf
const knitted = (turn: number) => paint('#a63c82', WOOL, ([x, , z]) => {
  const along = (((Math.atan2(x, z) / TAU) * 3 + turn) % 1 + 1) % 1
  if (along < 0.16) return mustard
  if (along > 0.22 && along < 0.32) return oatWool
  return Math.sin(Math.atan2(x, z) * 22) > 0.72 ? purl : null
})
const WRAPS = [0.1, 0.62, 0.3, 0.84].map(knitted)

const LOLLIES = ['#ff5d7c', '#ffd34f', '#7ddc6b'].map((color) => paint(color, { gloss: 0.7, shade: '#7a2f7c' }))
const lollyStick = paint('#e8c48c')
// Ice, or something colder that is sold on a stick
function icicle(k: Rig, from: V3, to: V3, radius: number, i = 0) {
  if (!k.skin) return k.cone(from, to, radius, icy)
  const at = (t: number) => from.map((v, axis) => mix(v, to[axis]!, t)) as V3
  k.limb(at(0), at(0.3), radius * 0.36, radius * 0.36, lollyStick)
  k.limb(at(0.34), at(0.8), radius * 0.95, radius * 0.9, LOLLIES[i % 3]!)
}

// One breath, drifting off
function breathCloud(k: Rig, p: Pose, mouth: V3, size: number, way: V3 = [-0.12, 0.42, 0.34]) {
  const gone = (p.t + 0.6) % 1
  const [r, at] = [size * Math.sin(Math.min(1, gone * 1.1) * Math.PI), add(mouth, scale(way, gone))]
  if (r < size * 0.35) return
  k.soft(0.05, () => {
    k.ball(at, r, breath)
    k.ball(add(at, [r * 0.95, r * 0.25, 0]), r * 0.72, breath)
    k.ball(add(at, [-r * 0.8, r * 0.3, r * 0.4]), r * 0.66, breath)
  })
}
const tastes = (p: Pose) => p.t < 0.2 && !p.sleep && !p.eat && !p.hurt && !p.wind && !p.special
function forkedTongue(k: Rig, from: V3, long: number) {
  const fork = add(from, [0, -0.05, long * 0.55])
  k.limb(from, fork, 0.026, 0.024, tongue)
  k.both(() => k.limb(fork, add(fork, [0.13, 0.05, long * 0.45]), 0.022, 0.018, tongue))
}

// A flat piece of scarf along a path. Thin is the axis it lies on
function scarfEnd(k: Rig, path: V3[], width: number, thin: 'y' | 'z', fringe: V3) {
  const flat: V3 = thin === 'y' ? [1, 0.34, 1] : [1, 1, 0.4]
  const back = (point: V3) => point.map((v, axis) => v / flat[axis]!) as V3
  k.at({ scale: flat }, () => {
    path.slice(1).forEach((to, i) => k.limb(back(path[i]!), back(to), width, width, i % 5 === 1 ? mustard : i % 5 === 3 ? oatWool : mulberry))
  })
  const end = path.at(-1)!
  for (const [i, side] of [-1, -0.33, 0.33, 1].entries()) {
    const from: V3 = add(end, thin === 'y' ? [side * 0.05, 0, side * width * 1.1] : [side * width * 0.75, 0, 0])
    k.limb(from, add(from, scale(fringe, i % 2 ? 1 : 0.8)), 0.042, 0.03, i % 2 ? mustard : oatWool)
  }
}

interface Muzzle { open: number; eye: number; style: EyeStyle; tilt: number }
// Wide and flat, with the cold on its nose
function snakeFace(k: Rig, p: Pose, { open, eye, style, tilt }: Muzzle) {
  k.soft(0.09, () => {
    k.ball([0, 0.05, 0], [0.42, 0.28, 0.37], scaleHead)
    k.ball([0, -0.04, 0.25], [0.33, 0.17, 0.26], snout)
  })
  if (open) {
    k.at({ pos: [0, -0.12, 0.06], rot: [open * 24, 0, 0] }, () => k.ball([0, -0.03, 0.2], [0.3, 0.075, 0.28], belly))
    k.ball([0, -0.13, 0.28], [0.25, 0.04 + open * 0.06, 0.22], gullet)
    k.both(() => k.cone([0.15, -0.09, 0.43], [0.15, -0.3 - open * 0.04, 0.46], 0.055, rime))
  } else {
    const droop = p.sad * 0.05
    k.line([[-0.36, -0.03 - droop, 0.24], [-0.25, -0.1, 0.4], [-0.1, -0.12 + droop, 0.49], [0.1, -0.12 + droop, 0.49], [0.25, -0.1, 0.4], [0.36, -0.03 - droop, 0.24]], '#22386e')
    if (tastes(p)) forkedTongue(k, [0, -0.12, 0.48], 0.36)
  }
  k.both(() => {
    k.eye([0.255, 0.1, 0.27], [0.62, 0.1, 1], [eye, eye * 1.12], { style, iris: '#a4dc2e', white: '#fbffe6', dark: '#1a1840', tilt, look: [0, p.sad * -0.5] })
    k.line([[0.13, 0.27 + p.sad * 0.03, 0.27], [0.34, 0.23 - p.sad * 0.04, 0.17]], '#22386e', [0.4, 0.4, 1])
    k.ball([0.345, -0.03, 0.19], [0.06, 0.045, 0.06], flushed, [0, 50, 0])
  })
}

// Thin little snake somewhere inside a scarf
const aspicle: Creature = {
  id: 'aspicle', size: 0.84, gait: 'drift', head: { at: [0, 1.72, 0.16], r: 0.66 }, life: { nod: 0 },
  build(k, p) {
    const [winding, hidden] = beats(p)
    const low = Math.max(p.sleep, p.rest * 0.4)
    const [cold, sway] = [shiver(p, 0.022), wave(p, 0.05)]
    const crawl = p.walk * wave(p, 0.12)
    const squeeze = 1 - low * 0.16 - p.wind * 0.08 + hidden * 0.03
    const stack: [y: number, radius: number, thick: number, tilt: number][] = [[0.42, 0.4, 0.2, 4], [0.74, 0.43, 0.205, -7], [1.03, 0.36, 0.19, 7], [1.26, 0.27, 0.165, -6]]
    k.limb([0, 0.3, 0], [0, 1.12 * squeeze, 0], 0.36, 0.22, purl)
    stack.forEach(([y, radius, thick, tilt], i) => k.ring([cold * i * 0.4 + crawl * (i - 1.5) * 0.3, y * squeeze, 0], radius + low * 0.05, thick, WRAPS[i]!, [tilt + wave(p, 1.5, i * 0.2), winding * 60 * i, tilt * 0.7]))
    // Thin loops, tucked under the wool
    k.ring([crawl * 0.5, 0.12, 0], 0.56, 0.115, scaleBlue)
    k.ring([-crawl * 0.5, 0.25, -0.03], 0.42, 0.11, scaleDeep, [4, 0, 3])

    const neckTop: V3 = [cold, 1.28 * squeeze, 0.02]
    const face = toward([cold * 1.6, 1.78, 0.14], [p.wind, [0, 1.42, 0.04]], [p.strike, [-0.02, 1.4, 0.96]], [p.cast, [0, 1.98, 0.1]], [p.hurt, [0.06, 1.62, -0.16]],
      [p.eat, [0, 0.8, 0.86]], [p.joy, [sway, 2.0, 0.14]], [p.sad, [0, 1.5, 0.26]], [p.sleep, [0.06, 1.24, 0.26]], [p.rest, [0, 1.56, 0.16]], [winding, [0, 1.62, 0.12]])
    if (hidden) {
      // Only the nose is left outside
      k.ball([0, 1.36, 0], [0.32, 0.17, 0.32], WRAPS[2]!)
      k.ball([0, 1.2, 0.48], [0.17, 0.12, 0.14], snout)
      k.ball([0, 1.24, 0.56], [0.12, 0.085, 0.09], coldNose)
      breathCloud(k, { ...p, t: 0.9 }, [-0.2, 1.1, 0.8], 0.17)
      k.wear([0, 1.26, 0], [0.42, 0.31, 0.4])
    } else {
      k.tube(curve([[0, 1.12 * squeeze, 0], neckTop, add([0, 1, 2].map((axis) => mix(neckTop[axis]!, face[axis]!, 0.6)) as V3, [0, p.strike * 0.16 + p.eat * 0.5, p.eat * 0.1]), add(face, [0, -0.1, -0.12])], 3), 0.13, 0.13, scaleBlue)
      const nod = p.strike * -6 + p.eat * 30 + p.sad * 22 + p.sleep * 12 - p.joy * 12 - p.cast * 12 - p.hurt * 14 - p.wind * 4
      k.at({ pos: face, rot: [nod, winding * 24, wave(p, 2, 0.2) + p.sleep * 12 - p.rest * 5] }, () => {
        snakeFace(k, p, { open: p.strike * 0.9 + p.joy * 0.4 + (p.eat && p.eat < 1 ? 0.5 : 0), eye: 0.135, style: p.sad || p.rest ? 'calm' : 'bold', tilt: 0 })
        k.wear([0, 0.06, 0.02], [0.42, 0.31, 0.4])
      })
      if (!p.sleep && !p.strike && !p.hurt && !p.eat && !tastes(p)) breathCloud(k, p, add(face, [-0.12, 0, 0.62]), 0.1 + p.cast * 0.08)
    }

    const flutter = wave(p, 0.05, 0.3)
    const flying = p.strike * 0.5 + p.joy * 0.5 + p.cast * 0.4 + winding * 0.7
    scarfEnd(k, curve([[-0.2, 1.14 * squeeze, 0.3], [-0.24, 0.98 * squeeze, 0.58], [-0.26 - flying * 0.3, 0.72 + flying * 0.4, 0.66 + flying * 0.12], [-0.28 - flying * 0.7 + flutter, 0.42 + flying * 0.9, 0.7 + flying * 0.1]], 2), 0.17, 'z', [flutter * 0.5 - flying * 0.1, -0.16 + flying * 0.2, 0.02])
    const drag: V3[] = [[0.06, 0.74, -0.58], [0.26, 0.26, -0.8], [0.8, 0.08, -0.94 + crawl], [1.34, 0.08, -0.5 - crawl], [1.34, 0.08, 0.22 + crawl], [0.94, 0.08, 0.86 - crawl], [0.42, 0.08, 1.08]]
    scarfEnd(k, curve(drag, 2), 0.21, 'y', [-0.3, 0, 0.1])

    const rattling = p.cast + p.joy + p.special + (shiver(p, 1) ? 0.4 : 0)
    const buzz = Math.cos(p.t * TAU * 3) * 0.04 * rattling
    const lift = p.cast * 0.22 + p.joy * 0.2 + p.special * 0.16 + p.wind * 0.12 - p.sad * 0.4 - low * 0.42
    const tip: V3 = [0.9 + sway * 0.6 + buzz + low * 0.16, 0.74 + lift, 0.12 + low * 0.2]
    k.tube(curve([[0.2, 0.12, 0.34], [0.56, 0.1, 0.56 + crawl], [0.9, 0.1, 0.42 - crawl], [1.02 + sway * 0.3, 0.36 + lift * 0.4, 0.14], tip], 3), 0.115, 0.07, scaleBlue)
    k.ball(tip, 0.1, rime)
    k.ball(add(tip, [-0.01, 0.1, 0]), 0.085, scaleDeep)
    icicle(k, add(tip, [-0.02, 0.12, 0]), add(tip, [-0.1 + buzz * 2, 0.68 + p.cast * 0.16, -0.02]), 0.115)
  },
}

const parka = '#8a3a86'
const PARKA = { shade: '#2a1458', contrast: 1.1 }
const seam = paint('#6a2a72', PARKA)
const patch = paint('#c8f26a')
const parkaPlain = paint(parka, PARKA)
// The spectacles every cobra has on its back, as real ones
const spectacles = (x: number, y: number) => {
  const [aside, up] = [Math.abs(x), y - 0.14]
  const lens = Math.hypot(aside - 0.36, up)
  if (Math.abs(lens - 0.23) < 0.06 || lens < 0.09) return true
  return aside < 0.14 ? Math.abs(up - 0.05) < 0.045 : aside > 0.58 && Math.abs(up - 0.06 - (aside - 0.58) * 0.5) < 0.045
}
const parkaBack = paint(parka, PARKA, ([x, y, z]) => {
  if (z > 0.1) return lining
  return z < 0 && spectacles(x, y) ? patch : Math.abs((((y + Math.abs(x) * 0.18) * 2.4 + 9) % 1) - 0.5) < 0.07 ? seam : null
})
const lining = paint('#2b1650', { contrast: 0.7 })
const fur = paint('#fdf3e6', { shade: '#7a5a9c', contrast: 1.15 })
const furTip = paint('#d9c0c6', { shade: '#5a3a80' })
const strandLight = paint('#96d4e4', frosty, ([, y]) => (y > 0.5 ? rime : null))
const strandDeep = paint('#5b9fc6', frosty, ([, y]) => (y > 0.62 ? rime : null))
const scutes = paint('#7cc7dc', { ...frosty, gloss: 0.2 }, ([x, y, z]) => (z > 0.3 && Math.abs(x) < 0.78 ? (y < -0.45 ? scaleDeep : belly) : z < 0 && Math.abs(x) < 0.5 - y * 0.4 ? scaleDeep : null))

// Laid like rope on a quay
function ropeLoop(k: Rig, [x, y, z]: V3, radius: number, thick: number, turn: number) {
  const strands = Math.round((radius * TAU) / (thick * 0.98))
  around(strands, (angle, i) => k.at({ pos: [x, y, z], rot: [0, angle + turn, 0] }, () => {
    k.ball([0, 0, radius], [thick * 1.24, thick * 0.66, thick * 0.96], i % 3 === 0 ? strandDeep : strandLight, [0, -14, 36])
  }))
}

const RIM = smooth([[0, 0.96], [0.62, 0.88], [1.1, 0.46], [1.08, -0.08], [0.66, -0.6], [0.28, -1.02], [-0.28, -1.02], [-0.66, -0.6], [-1.08, -0.08], [-1.1, 0.46], [-0.62, 0.88]], 3)
const sized = (points: V2[], by: number): V2[] => points.map(([x, y]) => [x * by, y * by])

// Short over the brow, long at the sides
const HANGING: V3[] = [[-1.24, 0.08, 0.7], [-1.02, 0.56, 0.4], [-0.68, 0.76, 0.44], [-0.34, 0.86, 0.26], [0, 0.88, 0.36], [0.34, 0.86, 0.24], [0.68, 0.76, 0.46], [1.02, 0.56, 0.36], [1.24, 0.08, 0.74], [0.98, -0.34, 0.44], [-0.98, -0.34, 0.44]]

interface Hooded { flare: number; swing: number; open: number; mittens: V3 }
function cobraHood(k: Rig, p: Pose, { flare, swing, open, mittens }: Hooded) {
  k.at({ scale: [flare, 1, 1] }, () => {
    k.soft(0.2, () => {
      k.ball([0, 0.1, -0.16], [1.1, 0.88, 0.36], parkaBack)
      k.ball([0, -0.62, -0.14], [0.5, 0.52, 0.28], parkaPlain)
    })
    k.plate(sized(RIM, 0.9), 0.08, lining, { pos: [0, 0, 0.1], round: 0.02 })
    for (const y of [-0.92, -0.74, -0.56, -0.38]) k.ball([0, y, 0.12], [0.3, 0.13, 0.16], scutes)
    k.soft(0.05, () => RIM.forEach(([x, y], i) => {
      k.ball([x, y, 0.12], [0.165, 0.165, 0.17], fur)
      if (i % 2) k.cone([x * 1.02, y * 1.02, 0.12], [x * 1.24, y * 1.22 - 0.03, 0.06], 0.1, furTip)
    }))
    for (const [i, [x, y, long]] of HANGING.entries()) {
      const lean = Math.sin(i * 2.1) * swing
      const far = long * (1 + p.cast * 0.3)
      icicle(k, [x, y, 0.27], [x + lean * far, y - far, 0.3 + Math.abs(lean) * 0.1], long > 0.4 ? 0.13 : 0.1, i)
    }
  })
  k.both((side) => {
    const [from, to]: V3[] = [[0.28, -0.86, 0.24], [mittens[0] + wave(p, 0.03, side * 0.1), mittens[1], mittens[2]]]
    k.tube(curve([from!, [mix(from![0], to![0], 0.6), Math.min(from![1], to![1]) + Math.abs(from![1] - to![1]) * 0.35, mix(from![2], to![2], 0.6) + 0.04], to!], 3), 0.04, 0.04, oatWool)
    k.at({ pos: to!, rot: [0, 0, mittens[1] > -0.4 ? 180 - 24 : wave(p, 5, 0.2)] }, () => {
      k.ring([0, -0.05, 0], 0.11, 0.06, oatWool)
      k.ball([0, -0.27, 0], [0.18, 0.22, 0.12], mustard)
      k.ball([-0.17, -0.2, 0.03], [0.065, 0.12, 0.065], mustard, [0, 0, -36])
    })
  })
  const fierce = p.wind || p.strike
  k.at({ pos: [0, -0.08 - p.wind * 0.04, 0.28 + p.strike * 0.3 - p.wind * 0.1], rot: [p.strike * -6, 0, 0], scale: 1.28 }, () => {
    snakeFace(k, p, { open, eye: 0.13, style: fierce ? 'angry' : p.rest || p.sad ? 'calm' : 'bold', tilt: fierce ? 0 : -6 })
  })
  k.wear([0, 0.02, 0.04], [1.02 * flare, 0.98, 0.7])
}

// Great cobra that will not admit it is cold
const cobrrra: Creature = {
  id: 'cobrrra', size: 1, gait: 'drift', head: { at: [0, 2.5, 0.12], r: 1.16 }, life: { nod: 0 },
  build(k, p) {
    const [hunched, ringing] = beats(p)
    const cold = shiver(p, 0.025) + (hunched || ringing ? 0.03 : 0)
    const low = Math.max(p.sleep, p.rest * 0.34)
    const crawl = p.walk * wave(p, 0.07)
    ropeLoop(k, [crawl, 0.21, 0], 0.86, 0.23, wave(p, 2) + p.walk * p.t * 24)
    ropeLoop(k, [-crawl, 0.54, 0], 0.62, 0.215, 12 - p.walk * p.t * 24)
    ropeLoop(k, [crawl, 0.84 - low * 0.06, 0], 0.4, 0.2, 30)
    k.ball([0, 0.5, 0], [0.7, 0.42, 0.7], scaleDeep)

    const hood = toward([cold + p.walk * wave(p, 0.09, 0.2), 2.52, 0.12], [p.wind, [0, 2.34, -0.3]], [p.strike, [0, 2.0, 0.72]], [p.cast, [0, 2.62, 0.06]], [p.hurt, [0.08, 2.34, -0.2]], [p.eat, [0, 1.56, 0.78]],
      [p.joy, [0, 2.62, 0.1]], [p.sad, [0, 2.1, 0.36]], [p.sleep, [0.04, 1.62, 0.36]], [p.rest, [0, 2.26, 0.2]], [hunched, [cold, 2.16, 0.24]], [ringing, [-cold, 2.58, 0.08]])
    const base: V3 = [0, 0.84, 0]
    const spine = curve([base, [0, 1.1, -0.2 - p.wind * 0.1], [hood[0] * 0.6, mix(1.1, hood[1] - 0.6, 0.55), hood[2] - 0.44], [hood[0], hood[1] - 0.52, hood[2] - 0.12]], 3)
    k.soft(0.07, () => spine.forEach((at, i) => k.ball(at, [0.32 + i * 0.012, 0.2, 0.3], scutes)))
    const lean = 4 + p.strike * 10 - p.wind * 8 - p.cast * 6 + p.eat * 34 + p.sad * 20 + p.sleep * 30 - p.joy * 8 + hunched * 14 - ringing * 10 + p.rest * 5 - p.hurt * 8
    const mittens = toward([0.44, -1.36, 0.42], [p.strike, [0.7, -0.9, -0.2]], [p.cast, [1.26, 0.1, 0.5]], [p.joy * (1 - p.cast), [1.2, 0.2, 0.46]], [p.wind, [0.4, -1.1, 0.5]], [p.sleep, [0.5, -1.0, 0.42]], [p.sad, [0.3, -1.3, 0.3]], [hunched, [0.2, -0.86, 0.5]], [ringing, [1.24, 0.2, 0.4]])
    k.at({ pos: hood, rot: [lean + wave(p, 1.4, 0.1), 0, wave(p, 1.6, 0.25) + p.sleep * 7 + cold * 60] }, () => {
      cobraHood(k, p, { flare: 1 + p.cast * 0.1 + ringing * 0.08 + p.strike * 0.04 - p.wind * 0.12 - p.sleep * 0.14 - p.sad * 0.12 - hunched * 0.16, swing: wave(p, 0.05) + ringing * 0.7 + hunched * 0.24 + p.hurt * 0.4, open: p.strike + p.joy * 0.35 + (p.eat && p.eat < 1 ? 0.5 : 0) + ringing * 0.4, mittens })
      if (!p.strike && !p.hurt && !p.eat && !tastes(p)) breathCloud(k, p, [-0.46, -0.5, 1.0], p.sleep ? 0.12 : 0.17 + p.cast * 0.06, [-0.2, 0.26, 0.2])
      if (ringing) chimes(k, p)
    })

    const lift = p.cast * 0.24 + p.joy * 0.2 + p.special * 0.14 - p.sad * 0.3 - low * 0.42
    const tip: V3 = [1.12 + wave(p, 0.04), 1.02 + lift, -0.5]
    k.tube(curve([[0.62, 0.3, -0.7], [1.0, 0.24, -0.72], [1.26, 0.5 + lift * 0.3, -0.62], tip], 3), 0.19, 0.09, scaleBlue)
    k.ball(tip, 0.13, rime)
    k.ball(add(tip, [-0.03, 0.14, 0]), 0.11, scaleDeep)
    k.ball(add(tip, [-0.05, 0.26, 0]), 0.09, rime)
    icicle(k, add(tip, [-0.06, 0.3, 0]), add(tip, [-0.2, 1.04 + p.cast * 0.16, 0]), 0.15)
  },
}
const ringOut = paint('#e9ffb0', { glow: true })
// What the icicles say
function chimes(k: Rig, p: Pose) {
  for (const [x, y, size] of [[-1.3, 0.86, 0.15], [1.36, 0.78, 0.17], [-1.5, 0.1, 0.11], [1.56, 0, 0.12], [0.3, 1.36, 0.14]] as const) k.at({ pos: [x, y, 0.2], rot: [0, 34, p.t * 60] }, () => {
    k.limb([-size, 0, 0], [size, 0, 0], 0.03, 0.03, ringOut)
    k.limb([0, -size, 0], [0, size, 0], 0.03, 0.03, ringOut)
  })
}

const dusky = { shade: '#3a2f78', contrast: 1.1 }
const chinchilla = paint('#b9b2d9', { ...dusky, grain: 0.05 })
const chinchillaDeep = paint('#8f86bd', { ...dusky, grain: 0.05 })
const creamDown = paint('#fbf4f0', { shade: '#7f6fb0' })
const petrol = paint('#256a80', { gloss: 0.3, shade: '#141f56', contrast: 1.15 })
const petrolLight = paint('#3a8a9c', { gloss: 0.3, shade: '#1b2a66', contrast: 1.15 })
const petrolDeep = paint('#1b4a66', { gloss: 0.2, shade: '#10163f' })
const gilt = paint('#f0b94a', { gloss: 0.5, shade: '#7a3a50' })
const giltHole = paint('#8a5530')
const earPink = paint('#f2a9bd', { shade: '#7a3f86' })
const nosePink = paint('#e0708f', { gloss: 0.4 })
const INK = '#2a2150'

const crease = paint('#d9cfe8', { shade: '#7f6fb0' })
const CUSHION_BUTTONS = [-0.08, -0.4, -0.68]
const pulled = (x: number, y: number) => Math.hypot(x, y) < 0.4 && Math.abs(Math.sin(Math.atan2(y, x) * 2 + 0.78)) < 0.2
// Drawn in around every button
const tufted = paint('#b9b2d9', { ...dusky, grain: 0.05 }, ([x, y, z]) => {
  if (z < 0) return pulled(x * 0.6, (y - 0.06) * 0.6) ? chinchillaDeep : null
  if (Math.hypot(x / 0.62, (y + 0.42) / 0.56) > 1) return null
  return CUSHION_BUTTONS.some((at) => pulled(x, y - at)) ? crease : creamDown
})
const roundButton = (k: Rig, pos: V3, size: number, rot: V3 = [0, 0, 0]) => k.at({ pos, rot, scale: size }, () => {
  k.ball([0, 0, 0], [1, 1, 0.42], gilt)
  k.both(() => k.ball([0.32, 0, 0.36], [0.17, 0.17, 0.12], giltHole))
})
const PLUME = smooth([[0, -0.5], [0.16, -0.16], [0.2, 0.2], [0, 0.56], [-0.18, 0.24], [-0.12, -0.14]], 3)
const feather = paint('#fffaf4', { shade: '#7f8fd0' }, ([x, y]) => (Math.abs(x) < 0.03 && y < 0.3 ? chinchilla : null))
const featherAt = (k: Rig, pos: V3, size: number, turn: number) => k.at({ pos, rot: [0, 34, turn], scale: size }, () => k.plate(PLUME, 0.06, feather, { round: 0.03 }))
const dreamDrop = paint('#cfe6ff', { gloss: 0.8, shade: '#6f8fe0' })

const EDGE = smooth([[0, 0.7], [0.5, 0.72], [0.84, 0.86], [0.86, 0.4], [0.84, -0.1], [1.0, -0.6], [0.5, -0.62], [0, -0.68], [-0.5, -0.62], [-1.0, -0.6], [-0.84, -0.1], [-0.86, 0.4], [-0.84, 0.86], [-0.5, 0.72]], 2)
function bigEar(k: Rig, size: V3, rot: V3, pos: V3, drop = 0) {
  k.at({ pos, rot }, () => {
    k.ball([0, size[1] * 0.78, 0], size, chinchilla)
    k.ball([0.01, size[1] * 0.76, size[2] * 0.55], [size[0] * 0.74, size[1] * 0.76, size[2] * 0.7], earPink)
    if (drop) k.ball([0.02, size[1] * 1.72, 0.04], drop, pearl)
  })
}
const closedEye = (k: Rig, [x, y, z]: V3, wide: number) => k.line([[x - wide, y + 0.03, z + 0.04], [x - wide * 0.4, y - 0.04, z + 0.04], [x + wide * 0.4, y - 0.04, z + 0.01], [x + wide, y + 0.03, z - 0.06]], INK, [0.4, 0, 1], 2)

// A cushion that is somebody
const chinchillow: Creature = {
  id: 'chinchillow', size: 0.84, gait: 'hop', head: { at: [0, 1.22, 0.2], r: 0.9 }, life: { nod: 0 },
  build(k, p) {
    const [posing, gone] = beats(p)
    const poses = posing + gone
    const dozing = p.t > 0.45 && p.t < 0.75 && !p.walk && !p.special ? 1 : 0
    const down = Math.max(p.sleep, gone * 0.5)
    const leap = p.walk * Math.max(0, -wave(p, 1)) * 0.2 + p.joy * 0.26 + p.cast * 0.14 + p.strike * 0.3
    const flat = 1 - down * 0.2 - dozing * 0.03 - p.rest * 0.1 - p.sad * 0.12 - p.wind * 0.16 + p.joy * 0.05 + wave(p, 0.02)
    const body = {
      pos: [gone * -0.34, leap + p.strike * 0.12 + gone * 0.62, p.strike * 0.3 - p.hurt * 0.1] as V3,
      rot: [p.strike * 6 - p.hurt * 12 + p.eat * 10 + p.sad * 6 + p.sleep * 12, posing * 12, gone * -42 + posing * 9 + dozing * 3 + wave(p, 1.5, 0.2)] as V3,
      scale: [1 + (1 - flat) * 0.5, flat, 1 + (1 - flat) * 0.4 - p.hurt * 0.12] as V3,
    }

    k.at(body, () => {
      k.soft(0.2, () => {
        k.ball([0, 0.84, 0], [0.92, 0.76, 0.64], tufted)
        k.both(() => {
          k.limb([0.44, 0.5, 0], [0.94, 0.3, 0], 0.3, 0.07, chinchilla)
          k.limb([0.44, 1.3, 0], [0.76, 1.62, 0], 0.3, 0.12, chinchilla)
        })
        k.ball([0, 1.2, 0.2], [0.64, 0.42, 0.46], chinchilla)
      })
      EDGE.forEach(([x, y], i) => {
        const [u, v] = EDGE[(i + 1) % EDGE.length]!
        k.limb([x, y + 0.9, -0.02], [u, v + 0.9, -0.02], 0.055, 0.055, petrol)
      })
      for (const [y, z] of [[0.78, 0.64], [0.52, 0.6], [0.3, 0.48]] as const) roundButton(k, [0, y, z], 0.115, [(0.78 - y) * 70, 0, 0])
      roundButton(k, [0, 0.9, -0.64], 0.15, [0, 180, 0])
      k.both((side) => {
        const droop = p.sad * 44 + down * 40 + p.hurt * 30 + p.strike * 26 - p.joy * 14 - posing * 8 + p.rest * 14
        bigEar(k, [0.36, 0.44, 0.09], [-p.strike * 30, 14, -28 - droop + wave(p, 3, side * 0.1)], [0.58, 1.44, -0.04])
        k.ball([1.0, 0.27, 0], 0.075, gilt)
        k.cone([1.05, 0.05 + leap * 0.1, 0], [1.0, 0.25, 0], 0.1, petrolLight)
      })
      plushFace(k, p, posing, down, dozing * (p.t > 0.6 ? 1 : 0.4))
      k.both((side) => {
        const up = side === -1 ? poses : 0
        const hand = toward([0.46, 0.72, 0.58], [p.cast, [0.96, 1.2, 0.36]], [p.joy * (1 - p.cast), [0.8, 1.3, 0.4]], [p.eat, [0.12, 0.88, 0.76]], [p.wind, [0.46, 0.8, 0.52]], [p.strike, [0.62, 0.96, 0.6]], [up, [0.62, 1.06, 0.62]], [p.sleep, [0.36, 0.66, 0.6]])
        k.limb([0.52, 0.84, 0.34], hand, 0.13, 0.11, chinchilla)
        k.ball(hand, [0.12, 0.1, 0.11], creamDown)
      })
      if (p.eat) k.ball([0, 0.94, 0.84], 0.13 - p.eat * 0.04, earPink)
    })
    k.both((side) => {
      const kick = gone * (side === 1 ? 0.36 : 0.5)
      const foot: V3 = [0.38 - gone * 0.3 * side, 0.09 + leap * 0.8 + kick, 0.52 - p.strike * 0.5]
      k.limb([0.36 - gone * 0.3 * side, 0.26 + leap + kick, 0.1 + p.strike * 0.1], add(foot, [0, 0, -0.08]), 0.14, 0.1, chinchillaDeep)
      k.ball(foot, [0.13, 0.085, 0.16], earPink)
    })
    const lift = p.joy * 0.3 + p.cast * 0.2 + leap * 0.6 - p.sad * 0.7 - p.sleep * 0.62 - p.rest * 0.3 - gone * 0.6
    const brush: V3[] = [[0.2, 0.46 + leap * 0.6, -0.4], [0.72, 0.4 + leap * 0.5, -0.72], [1.14 + wave(p, 0.03), 0.72 + lift * 0.6, -0.7], [1.2 + wave(p, 0.07), 1.18 + lift, -0.56]]
    bushyTail(k, curve(brush, 2), 0.15)

    if (p.strike || p.hurt || p.cast) for (const [i, [x, y, z]] of FLUFF.entries()) featherAt(k, [x * (1 + p.hurt * 0.2), y + p.cast * 0.3 + (i % 2) * 0.1, z], 0.2 + (i % 3) * 0.05, i * 70 + p.cast * 40)
    if (p.sleep || gone) {
      const at: V3 = gone ? [-0.02, 1.5, 0.92] : [-0.16, 0.86, 1.0]
      k.ball(at, 0.12 + p.breath * 0.04 + gone * 0.07, dreamDrop)
      if (p.sleep) featherAt(k, [0.1, 1.86 + p.breath * 0.08, 0.3], 0.22, 60)
    }
  },
}
// A brush, not a rope
function bushyTail(k: Rig, line: V3[], thin: number) {
  const thick = (i: number) => thin + Math.sin((i / (line.length - 1)) * 2.5) * 0.14
  k.soft(0.09, () => {
    line.forEach((at, i) => k.ball(at, thick(i), chinchillaDeep))
    line.slice(1).forEach((at, i) => {
      const way = unit(add(at, scale(line[i]!, -1)))
      for (const [x, z] of [[1, 0.2], [-0.7, 0.7], [-0.4, -0.9]] as const) {
        const root = add(at, scale([x, 0, z], thick(i) * 0.7))
        k.cone(root, add(root, add(scale(way, 0.26), scale([x, 0, z], 0.16))), 0.12, i > line.length - 4 ? creamDown : chinchilla)
      }
    })
    k.cone(line.at(-1)!, add(line.at(-1)!, scale(unit(add(line.at(-1)!, scale(line.at(-2)!, -1))), 0.42)), 0.17, creamDown)
  })
}
const FLUFF: V3[] = [[-0.96, 1.5, 0.2], [0.98, 1.84, 0], [-0.62, 2.0, -0.2], [1.24, 1.24, 0.2], [-1.16, 0.86, 0.3]]

function plushFace(k: Rig, p: Pose, posing: number, down: number, dozing: number) {
  k.both((side) => {
    k.ball([0.13, 1.05, 0.6], [0.17, 0.12, 0.13], creamDown)
    if (down || p.joy || dozing > 0.5) closedEye(k, [0.3, 1.22, 0.58], 0.13)
    else k.eye([0.29, 1.24, 0.57], [0.46, 0.08, 1], posing ? [0.19, 0.21] : [0.16, 0.18], { style: p.sad || p.rest || dozing ? 'sleepy' : 'bold', iris: '#7a4fc0', dark: '#241a4a', look: [side * 0.1, p.sad * -0.5] })
    k.ball([0.47, 1.06, 0.52], [0.09, 0.055, 0.05], earPink, [0, 40, 0])
    for (const [y, drop] of [[1.1, 0.06], [1.04, -0.05]] as const) k.limb([0.28, y - 0.02, 0.66], [0.72, y - 0.02 + drop, 0.64], 0.018, 0.012, creamDown)
  })
  k.ball([0, 1.11, 0.72], [0.065, 0.05, 0.045], nosePink)
  k.line([[-0.09, 1.0, 0.73], [0, 0.97 + p.sad * 0.03, 0.74], [0.09, 1.0, 0.73]], INK)
  k.wear([0, 1.2, 0.12], [0.64, 0.5, 0.52])
}

const linen = paint('#fdf6ea', { shade: '#7a72b8' })
const beeswax = paint('#fff2cf', { shade: '#b07a50' })
const wick = paint('#d9c4a8')
const spent = paint('#4a3f5c')
const flame = paint('#ffc24a', { glow: true })
const smoke = paint('#c9c4e0', { shade: '#6a5fa0' })
const pearl = paint('#fff8ee', { gloss: 0.7 })

const TIERS: [y: number, radius: number, tall: number][] = [[0.38, 0.9, 0.34], [0.82, 0.8, 0.3], [1.2, 0.62, 0.26], [1.5, 0.42, 0.22]]
const PUFFS = 12
const downPanel = paint('#fdf6ea', { shade: '#7a72b8' })
// Every lozenge filled by hand
function quiltedGown(k: Rig, p: Pose, sink: number, swell: number) {
  k.limb([0, 0.86 * sink, 0], [0, 1.5 * sink, 0], 0.78, 0.3, petrolDeep)
  TIERS.forEach(([y, radius, tall], row) => {
    const sway = wave(p, 0.02 + p.walk * 0.09, row * 0.14)
    const wide = radius * (1 + swell * 0.12 + (1 - sink) * 0.3)
    const half = (wide * Math.PI) / PUFFS
    k.at({ pos: [sway, y * sink, 0] }, () => {
      k.soft(0.07, () => around(PUFFS, (angle) => k.at({ rot: [0, angle, 0] }, () => k.ball([0, 0, wide], [half * 1.3, tall, 0.24], petrol, [-14, 0, 0])), row % 2 ? 180 / PUFFS : 0))
      if (row < 3) around(PUFFS, (angle) => k.at({ rot: [0, angle, 0] }, () => k.ball([0, tall * 0.66, wide + 0.15 - row * 0.03], [0.05, 0.05, 0.04], gilt)), row % 2 ? 0 : 180 / PUFFS)
      // The same middle it had when it was small
      k.soft(0.05, () => k.ball([0, 0, wide + 0.05], [0.3 - row * 0.04, tall * 0.98, 0.25], downPanel, [-14, 0, 0]))
      if (row < 3) roundButton(k, [0, tall * 0.62, wide + 0.26 - row * 0.02], 0.1, [-10, 0, 0])
    })
  })
  around(18, (angle) => k.at({ rot: [0, angle, 0] }, () => k.ball([wave(p, 0.02), 0.11, 1.05 * (1 + swell * 0.1)], [0.21, 0.13, 0.16], linen)))
}

function chamberstick(k: Rig, p: Pose, pos: V3, rot: V3) {
  k.at({ pos, rot }, () => {
    k.ball([0, 0, 0], [0.3, 0.05, 0.3], gilt)
    k.ring([0, 0.04, 0], 0.27, 0.04, gilt)
    k.ring([-0.2, 0.02, 0.3], 0.11, 0.035, gilt, [90, 40, 0])
    k.limb([0, 0.04, 0], [0, 0.14, 0], 0.13, 0.12, gilt)
    k.limb([0, 0.12, 0], [0, 0.66, 0], 0.1, 0.095, beeswax)
    k.limb([0, 0.7, 0], [0.02, 0.86, 0], 0.028, 0.022, wick)
  })
}
// Only just not lit
function match(k: Rig, p: Pose, hand: V3, lit: boolean) {
  const head: V3 = add(hand, [-0.34, 0.2, 0.06])
  k.limb(hand, head, 0.03, 0.03, beeswax)
  k.ball(head, 0.055, lit ? flame : spent)
  if (lit) k.at({ pos: head }, () => {
    k.cone([0, 0.02, 0], [0.02, 0.3, 0], 0.1, flame)
    k.ball([0, 0.06, 0.03], 0.06, pearl)
  })
  else k.tube(curve([add(head, [0, 0.06, 0]), add(head, [0.1, 0.24, 0]), add(head, [-0.06, 0.42, 0]), add(head, [0.08, 0.62, 0])], 3), 0.05, 0.02, smoke)
}

function crownCap(k: Rig, p: Pose) {
  const tip: V3 = [0.86 + wave(p, 0.03, 0.2), 0.5 + wave(p, 0.03) - p.sad * 0.1, -0.24]
  k.soft(0.08, () => {
    k.ball([0, 0.48, -0.08], [0.4, 0.28, 0.38], linen)
    const fold = curve([[-0.04, 0.6, -0.1], [0.06, 0.9, -0.18], [0.36, 1.0 + wave(p, 0.02), -0.24], [0.7, 0.86, -0.26], tip], 3)
    fold.slice(1).forEach((at, i) => k.limb(fold[i]!, at, 0.32 - i * 0.021, 0.32 - (i + 1) * 0.021, i % 3 === 2 ? chinchilla : linen))
  })
  k.ball(add(tip, [0.02, -0.1, 0]), 0.13, gilt)
  k.ring([0, 0.36, -0.05], 0.4, 0.085, petrol, [-10, 0, 0])
  around(6, (angle, i) => k.at({ pos: [0, 0.36, -0.05], rot: [-10, angle, 0] }, () => {
    const tall = i === 0 ? 0.5 : 0.36
    k.cone([0, 0.0, 0.4], [0, tall, 0.6], 0.17, petrolLight)
    k.ball([0, tall + 0.02, 0.6], 0.075, gilt)
  }))
}

function dowagerFace(k: Rig, p: Pose, tempted: number, blowing: number) {
  k.soft(0.09, () => {
    k.ball([0, 0.06, 0], [0.42, 0.38, 0.38], chinchilla)
    k.both(() => k.ball([0.2, -0.13, 0.2], [0.22 + blowing * 0.03, 0.17 + blowing * 0.03, 0.2], creamDown))
  })
  k.both((side) => {
    const droop = p.sad * 22 + p.sleep * 16 - p.joy * 18 - tempted * 14 + p.hurt * 14
    bigEar(k, [0.28, 0.36, 0.08], [0, 16, -74 - droop + wave(p, 3, side * 0.1)], [0.32, 0.16, -0.06], 0.075)
    if (blowing || p.joy) closedEye(k, [0.2, 0.1, 0.35], 0.11)
    else k.eye([0.19, 0.12, 0.33], [0.48, 0.05, 1], tempted ? [0.15, 0.17] : [0.14, 0.155], { style: tempted || p.cast ? 'bold' : p.strike || p.wind ? 'angry' : 'calm', iris: '#7a4fc0', dark: '#241a4a', tilt: -6, look: [tempted ? -0.4 : 0, p.sad * -0.4] })
        k.ball([0.33, -0.05, 0.27], [0.08, 0.05, 0.05], earPink, [0, 45, 0])
    for (const [y, drop] of [[-0.08, 0.03], [-0.15, -0.07]] as const) k.limb([0.26, y, 0.36], [0.62, y + drop, 0.32], 0.018, 0.012, creamDown)
  })
  k.ball([0, 0.0, 0.42], [0.07, 0.055, 0.05], nosePink)
  if (blowing || p.cast) k.ball([0, -0.14, 0.4], [0.05, 0.05, 0.04], nosePink)
  else k.line([[-0.08, -0.12, 0.41], [0, -0.14, 0.43], [0.08, -0.12, 0.41]], INK)
}

// Grand old lady, strict about bedtime
const eiderdowager: Creature = {
  id: 'eiderdowager', size: 0.96, gait: 'drift', head: { at: [0, 2.44, 0.1], r: 0.98 }, life: { nod: 0 },
  build(k, p) {
    const [tempted, blowing] = beats(p)
    const sink = 1 - p.sleep * 0.16 - p.rest * 0.08 - p.sad * 0.05 - p.wind * 0.04
    const swell = p.cast + p.joy * 0.4 + p.strike * 0.3 + p.sleep * 0.5
    const [sway, top] = [wave(p, 0.02 + p.walk * 0.05, 0.5), 1.78 * sink]
    quiltedGown(k, p, sink, swell)
    bushyTail(k, curve([[0.1, 1.0 * sink, -0.86], [0.4, 1.12 * sink, -1.2], [0.74 + wave(p, 0.03), 1.5 * sink + p.joy * 0.1, -1.2], [0.72 + wave(p, 0.06), 1.96 * sink - p.sad * 0.3 + p.joy * 0.14, -1.04]], 2), 0.18)

    k.at({ pos: [sway, 0, 0] }, () => {
      k.ball([0, top, 0.02], [0.42, 0.34, 0.36], petrol)
      around(11, (angle) => k.at({ pos: [0, top + 0.26, 0.04], rot: [0, angle, 0] }, () => k.ball([0, 0, 0.32], [0.16, 0.13, 0.17], linen)))
      roundButton(k, [0, top + 0.06, 0.4], 0.075)

      const candleHand = toward([-0.86, top - 0.16, 0.6], [p.wind, [-0.7, top + 0.5, 0.36]], [p.strike, [-0.52, top - 0.22, 1.12]], [p.cast, [-0.98, top + 0.34, 0.44]], [p.joy * (1 - p.cast), [-0.96, top + 0.3, 0.4]], [p.hurt, [-0.94, top - 0.3, 0.44]],
        [p.sad, [-0.66, top - 0.3, 0.66]], [p.sleep, [-0.6, top - 0.34, 0.66]], [p.eat, [-0.8, top - 0.26, 0.58]], [p.special ? 1 : 0, [-0.62, top - 0.06, 0.72]])
      const freeHand = toward([0.62, top - 0.42, 0.52], [p.cast, [1.0, top + 0.34, 0.36]], [p.joy * (1 - p.cast), [0.8, top + 0.2, 0.4]], [p.hurt, [0.3, top + 0.84, 0.44]], [p.eat, [0.16, top + 0.36, 0.56]], [p.strike, [0.74, top - 0.3, 0.1]], [p.sad, [0.3, top - 0.12, 0.5]], [p.sleep, [0.2, top - 0.2, 0.56]],
        [tempted, [0.04, top + 0.36, 0.94]], [blowing, [0.1, top + 0.24, 0.94]])
      for (const [side, hand] of [[-1, candleHand], [1, freeHand]] as const) {
        k.ball([side * 0.52, top + 0.02, 0.08], [0.27, 0.25, 0.27], petrolLight)
        k.limb([side * 0.64, top - 0.06, 0.16], hand, 0.14, 0.1, chinchilla)
        k.ring([hand[0] - side * -0.02, hand[1] - 0.01, hand[2] - 0.06], 0.08, 0.05, linen, [80, 0, 0])
        k.ball(hand, 0.105, creamDown)
      }
      chamberstick(k, p, add(candleHand, [-0.06, 0.1, 0.08]), [p.strike * 54 - p.wind * 20, 0, p.hurt * 14 + p.sleep * 6])
      if (p.special) match(k, p, freeHand, tempted === 1)
      if (p.eat) k.ball(add(freeHand, [-0.06, 0.1, 0.06]), 0.11 - p.eat * 0.04, earPink)

      const bow = p.strike * 8 - p.wind * 6 - p.hurt * 16 + p.sleep * 22 + p.sad * 18 + p.eat * 8 - p.joy * 8 - p.cast * 8 + blowing * 10 + tempted * 4 - 3
      k.at({ pos: [0, top + 0.62 - p.sleep * 0.06, 0.08], scale: 1.1, rot: [bow + wave(p, 1), p.special ? -14 : 0, wave(p, 1.6, 0.2) + p.sleep * 7 - p.hurt * 8] }, () => {
        dowagerFace(k, p, tempted, blowing)
        crownCap(k, p)
        k.wear([0, 0.3, 0.0], [0.5, 0.42, 0.5])
      })
    })
    if (p.cast) for (const [i, [x, y, z]] of FLUFF.entries()) featherAt(k, [x * 1.2, y + 0.9 + (i % 2) * 0.2, z], 0.24 + (i % 3) * 0.05, i * 70)
  },
}

// Turns what is inside around a joint
const about = (k: Rig, joint: V3, shift: V3, rot: V3, build: () => void) => k.at({ pos: add(joint, shift), rot }, () => k.at({ pos: scale(joint, -1) }, build))

const duckling = { shade: '#a0522e', contrast: 1.05 }
const yellow = paint('#ffd552', duckling)
const mudBrown = paint('#9a6238', { shade: '#3f2448' })
const ducklingBack = paint('#ffd552', duckling, ([x, y, z]) => (y > 0.24 - z * 0.5 + Math.sin(x * 9) * 0.06 ? mudBrown : null))
// Brown cap, and a stripe through the eye
const ducklingHead = paint('#ffd552', duckling, ([x, y, z]) => (y > 0.52 + z * 0.24 || (Math.abs(y - 0.12) < 0.09 && z < 0.45 && Math.abs(x) > 0.4) ? mudBrown : null))
const bill = paint('#f08a3c', { gloss: 0.3, shade: '#8a2f4a' })
const billDark = paint('#b8562e', { shade: '#5a1f40' })
const webOrange = paint('#f28b3a', { shade: '#8a2f4a' })
const wellington = paint('#e23d42', { gloss: 0.6, shade: '#5c1648' })
const bootRim = paint('#fff1dc')
const sole = paint('#3a2c4a')
const laceBlue = paint('#3f73d6', { gloss: 0.15, shade: '#1c2470' })
const splash = paint('#8fe0f2', { gloss: 0.7, shade: '#2f7fc0' })
const minnow = paint('#ff8a5c', { gloss: 0.5 })

// Origin at the sole, toes towards z
type Boot = (k: Rig) => void
const redBoot: Boot = (k) => {
  k.soft(0.07, () => {
    k.limb([0, 0.18, -0.03], [0, 0.6, -0.04], 0.19, 0.225, wellington)
    k.ball([0, 0.15, 0.16], [0.2, 0.14, 0.28], wellington)
  })
  k.limb([0, 0.62, -0.04], [0, 0.67, -0.04], 0.255, 0.255, bootRim)
  k.ball([0, 0.05, 0.1], [0.22, 0.055, 0.35], sole)
}
const blueBoot: Boot = (k) => {
  k.soft(0.06, () => {
    k.limb([0, 0.16, -0.05], [0, 0.32, -0.06], 0.155, 0.17, laceBlue)
    k.ball([0, 0.13, 0.12], [0.165, 0.12, 0.24], laceBlue)
  })
  for (const [y, z] of [[0.34, 0.09], [0.26, 0.16], [0.24, 0.26]] as const) k.limb([-0.08, y, z], [0.08, y, z], 0.026, 0.026, bootRim)
  k.ball([0, 0.045, 0.06], [0.18, 0.05, 0.29], bootRim)
}
function webbedFoot(k: Rig) {
  for (const turn of [-28, 0, 28]) k.limb([0, 0.05, 0], [Math.sin(turn / 57.3) * 0.24, 0.04, Math.cos(turn / 57.3) * 0.26], 0.06, 0.05, webOrange)
}
const drops = (k: Rig, spots: readonly (readonly [number, number, number, number])[]) => spots.forEach(([x, y, z, r]) => k.limb([x, y, z], [x, y + r * 1.8, z], r, r * 0.2, splash))
const FIN = smooth([[0.16, 0], [0.04, 0.08], [-0.1, 0.03], [-0.2, 0.1], [-0.17, 0], [-0.2, -0.1], [-0.1, -0.03], [0.04, -0.08]], 2)

// Duckling in two boots, one of each
const waddlet: Creature = {
  id: 'waddlet', size: 0.8, head: { at: [0, 1.46, 0.3], r: 0.68 }, life: { nod: 0, stride: 1.15 },
  build(k, p) {
    const [stuck, emptying] = beats(p)
    const kicked = p.strike === 1 ? 1 : 0
    const seated = Math.max(emptying, p.rest, p.sleep * 0.7)
    const roll = p.walk * wave(p, 9) + wave(p, 1.5)
    const sink = seated * 0.34 + p.wind * 0.08 + p.sad * 0.06 - p.joy * 0.22 - p.cast * 0.06
    const swing = p.strike * 0.62 - p.wind * 0.42
    const redLift = p.wind * 0.12 + p.strike * 0.3 + p.joy * 0.2
    const ahead = seated * 0.42

    if (emptying) {
      about(k, [0, 0.36, 0], [-0.1, 0.62, 0.9], [118, 0, 8], () => redBoot(k))
      k.tube([[-0.1, 0.72, 1.18], [-0.1, 0.4, 1.3], [-0.1, 0.06, 1.32]], 0.13, 0.09, splash)
      k.ball([-0.1, 0.03, 1.32], [0.42, 0.035, 0.3], splash)
      k.at({ pos: [-0.12, 0.34, 1.44], rot: [0, 60, 70] }, () => k.plate(FIN, 0.07, minnow, { round: 0.03 }))
      k.at({ pos: [0.28, 0.12, 0.62], rot: [-60, 0, 0] }, () => webbedFoot(k))
    } else if (stuck) {
      k.at({ pos: [0.3, 0, 0.5], rot: [0, 0, -8] }, () => redBoot(k))
      k.at({ pos: [0.3, 0.42, 0.08], rot: [50, 0, 0] }, () => webbedFoot(k))
    } else if (kicked) {
      k.at({ pos: [0.16, 0.74, 1.36], rot: [-64, 0, 24] }, () => redBoot(k))
      drops(k, [[0.1, 0.5, 1.0, 0.07], [0.34, 0.9, 1.04, 0.06], [-0.1, 0.96, 1.0, 0.05]])
      k.at({ pos: [0.28, 0.44, 0.66], rot: [-30, 0, 0] }, () => webbedFoot(k))
    } else k.at({ pos: [0.3, redLift, swing + ahead], rot: [-seated * 34 - swing * 40, 8, 0] }, () => redBoot(k))
    k.at({ pos: [-0.28, p.joy * 0.24, ahead], rot: [-seated * 34, -10, 0] }, () => blueBoot(k))
    const hip = 0.62 - sink
    k.limb([0.26, hip, 0], [0.29, stuck ? 0.46 : 0.4 + redLift, (stuck ? 0.06 : swing * 0.7) + ahead * 0.4 + kicked * 0.1], 0.1, 0.07, webOrange)
    k.limb([-0.26, hip, 0], [-0.28, 0.3 + p.joy * 0.24, ahead * 0.6], 0.09, 0.07, webOrange)

    const tip = stuck * 16 + p.eat * 24 - p.hurt * 10 - kicked * 20 - seated * 6 + p.sad * 6
    about(k, [0, 0.7, 0], [0, -sink, stuck * 0.1], [tip, 0, roll], () => {
      k.soft(0.12, () => {
        k.ball([0, 0.8, -0.08], [0.48, 0.38, 0.54], ducklingBack)
        k.ball([0, 0.84, 0.22], [0.4, 0.36, 0.34], yellow)
        k.cone([0, 0.92, -0.42], [0, 1.24 + wave(p, 0.03, 0.2), -0.84], 0.22, mudBrown)
      })
      k.both((side) => {
        const flap = 14 + wave(p, 5, side * 0.08) + p.cast * 74 + p.joy * (70 + wave(p, 20)) + (stuck + kicked) * 62 + p.hurt * 50 + p.walk * (18 + wave(p, 10, side * 0.25)) - p.sad * 8
        k.at({ pos: [0.38, 0.98, -0.04], rot: [0, emptying ? -62 : 14, -90 + flap] }, () => k.soft(0.05, () => {
          k.ball([0.2, 0, 0], [0.27, 0.16, 0.08], yellow)
          for (const [x, y] of [[0.42, 0.06], [0.4, -0.07]] as const) k.ball([x, y, 0], [0.12, 0.07, 0.06], mudBrown)
        }))
      })
      const bow = p.eat * 34 + p.sleep * 26 + p.sad * 20 - p.joy * 12 - p.cast * 10 - stuck * 14 + emptying * 20 + p.strike * 4 - roll * 0
      about(k, [0, 1.12, 0.22], [0, -p.sleep * 0.12 - p.eat * 0.08, p.sleep * 0.04], [bow + wave(p, 2), 0, -roll * 1.3 + wave(p, 3, 0.2) + p.sleep * 8], () => ducklingFace(k, p, stuck + kicked, emptying))
    })
    if (p.cast) {
      k.ring([0, 0.03, 0], 0.86, 0.05, splash)
      drops(k, [[-0.86, 0.6, 0.4, 0.1], [0.92, 0.72, 0.1, 0.1], [-0.6, 1.0, -0.4, 0.07], [0.72, 1.1, -0.4, 0.07], [0.3, 0.4, 0.9, 0.09]])
    }
  },
}

function ducklingFace(k: Rig, p: Pose, startled: number, puzzled: number) {
  k.soft(0.08, () => {
    k.ball([0, 1.48, 0.28], [0.44, 0.41, 0.42], ducklingHead)
    k.both(() => k.ball([0.22, 1.36, 0.46], [0.2, 0.16, 0.18], yellow))
  })
  for (const [x, tall, back] of [[-0.05, 0.24, -0.1], [0.08, 0.32, -0.02], [0.2, 0.2, -0.12]] as const) k.cone([x * 0.6, 1.82, 0.24], [x * 1.8 + wave(p, 0.03, x), 1.86 + tall, 0.24 + back], 0.07, mudBrown)
  const open = p.strike || p.joy || startled || (p.eat && p.eat < 1) ? 1 : 0
  k.soft(0.04, () => {
    k.ball([0, 1.4, 0.72], [0.17, 0.075, 0.14], bill)
    k.ball([0, 1.375, 0.86], [0.19, 0.055, 0.14], bill)
  })
  k.ball([0, 1.33 - open * 0.07, 0.76], [0.15, 0.045, 0.16], open ? billDark : bill)
  k.both(() => {
    k.eye([0.25, 1.53, 0.6], [0.5, 0.06, 1], startled ? [0.15, 0.18] : [0.13, 0.155], { style: p.sad || p.rest ? 'calm' : 'bold', iris: '#4a3aa0', dark: '#231a40', look: [0, puzzled * -0.5 - p.sad * 0.5] })
    k.ball([0.37, 1.37, 0.56], [0.07, 0.045, 0.05], flushed, [0, 45, 0])
  })
  k.wear([0, 1.48, 0.26], [0.45, 0.42, 0.44])
}

const bottleGreen = paint('#1f8a62', { gloss: 0.45, shade: '#12245c', contrast: 1.2 })
const starched = paint('#fffaf0', { shade: '#7a86c4' })
const chestnut = paint('#94503a', { shade: '#3a1a48' })
const drakeGrey = paint('#d5cec8', { shade: '#5a5490', grain: 0.06 })
const drakeVest = paint('#d5cec8', { shade: '#5a5490', grain: 0.06 }, ([, y, z]) => (z < -0.2 && y < -0.1 ? tailBlack : null))
const tailBlack = paint('#2f2a44', { gloss: 0.3 })
const drakeBill = paint('#f5cb45', { gloss: 0.35, shade: '#8a4a3a' })
const crimson = paint('#cf2f4c', { gloss: 0.25, shade: '#4a1048' })
const braid = paint('#ffcf5a', { gloss: 0.4 })
const spat = paint('#fbf3e2', { shade: '#7a72b8' })
const patent = paint('#2f2a44', { gloss: 0.7 })
const plaster = paint('#f6cfa8')
const speculum = paint('#4668e0', { gloss: 0.5 })
const wingGrey = paint('#a59a98', { shade: '#3f3a78' }, ([x, y]) => {
  if (x > 0.42 && x < 0.86 && y < 0.02 && y > -0.26) return y > -0.03 || y < -0.21 ? starched : speculum
  return x > 0.9 ? tailBlack : null
})
const WING = smooth([[-0.08, 0.02], [0.16, 0.2], [0.6, 0.16], [1.02, 0.1], [1.3, 0.0], [1.06, -0.12], [1.12, -0.24], [0.84, -0.28], [0.8, -0.4], [0.5, -0.36], [0.2, -0.38], [-0.04, -0.2]], 2)
const wrongFeather = paint('#7fd8ee', { gloss: 0.2, shade: '#2a4fa8' }, ([x, y]) => (y > 0.5 ? starched : Math.abs(x - y * y * 0.3) < 0.02 ? starched : null))
const BENT = smooth([[-0.03, 0], [0.04, 0], [0.12, 0.2], [0.18, 0.36], [0.44, 0.48], [0.62, 0.42], [0.5, 0.6], [0.24, 0.62], [0.02, 0.42], [-0.06, 0.18]], 3)

const spatShoe: Boot = (k) => {
  k.ball([0, 0.1, 0.14], [0.15, 0.1, 0.28], patent)
  k.limb([0, 0.12, -0.03], [0, 0.32, -0.04], 0.15, 0.125, spat)
  k.ball([0, 0.15, 0.1], [0.14, 0.09, 0.13], spat)
  for (const y of [0.18, 0.28]) k.ball([0.14, y, 0], 0.03, patent)
}
// Outgrown years ago
const oldBoot: Boot = (k) => {
  k.at({ scale: 0.8 }, () => redBoot(k))
  k.box([0.06, 0.2, 0.33], [0.07, 0.05, 0.05], 0.02, plaster, [-34, 0, 18])
}

const SASH: V3[] = [[-0.3, 1.94, 0.12], [-0.2, 1.8, 0.46], [0.02, 1.56, 0.62], [0.26, 1.28, 0.56], [0.46, 1.06, 0.26], [0.5, 1.0, -0.1], [0.3, 1.2, -0.5], [0, 1.52, -0.52], [-0.24, 1.8, -0.3], [-0.3, 1.94, 0.12]]
function sash(k: Rig, p: Pose, loose: number) {
  const line = curve(SASH, 2)
  k.tube(line, 0.1, 0.1, crimson)
  for (const by of [-0.09, 0.09]) k.tube(line.map(([x, y, z]): V3 => [x * 1.04 + by * 0.6, y + by, z * 1.04]), 0.035, 0.035, braid)
  const medal: V3 = [0.24, 1.18, 0.66]
  k.ball(medal, [0.12, 0.12, 0.05], braid, [-10, 24, 0])
  k.ball(add(medal, [0.02, 0, 0.04]), [0.06, 0.06, 0.03], crimson, [-10, 24, 0])
  for (const [turn, long] of [[8, 0.5], [30, 0.4]] as const) k.plate([[-0.08, 0], [0.08, 0], [0.12, -long], [0, -long + 0.1], [-0.12, -long]], 0.04, crimson, { pos: [0.52, 1.02, 0.06], rot: [-loose * 60, 60, turn + wave(p, 6, turn / 60) + loose * 30], round: 0.02 })
}

// Drake with perfect posture and one bad day after the other
const mallardroit: Creature = {
  id: 'mallardroit', size: 0.93, head: { at: [0, 2.56, 0.16], r: 0.72 }, life: { nod: 0 },
  build(k, p) {
    const [tripping, floored] = beats(p)
    const slip = p.strike
    const pride = p.wind * 6 + p.joy * 6 + p.cast * 5 + wave(p, 1)
    const sit = p.sleep * 0.42 + p.rest * 0.16
    const upset = tripping + floored
    const whole = floored ? { pos: [0, -1.02, 0.1] as V3, rot: [92, 0, 0] as V3 } : { pos: [0, tripping * 0.22 + p.joy * 0.14, tripping * -0.2] as V3, rot: [tripping * 46, 0, tripping * -8] as V3 }

    about(k, [0, 1.36, 0], whole.pos, whole.rot, () => {
      const kick = slip * 0.5 + upset * 0.2
      k.both((side) => {
        const own = side === 1 ? 1 : 0
        const foot: V3 = [0.24, own * kick * 0.9 + (1 - own) * upset * 0.1, 0.02 + own * (kick * -0.7 - p.wind * 0.1) + sit * 0.7]
        k.limb([0.22, 0.86 - sit, -0.06], add(foot, [0, 0.3, -0.02]), 0.1, 0.075, webOrange)
        if (floored && own) webFootAt(k, foot)
        else k.at({ pos: foot, rot: [own * kick * 70 + upset * 40 - sit * 60, 10, 0] }, () => (own ? oldBoot : spatShoe)(k))
      })
      about(k, [0, 1.1, 0], [0, -sit, 0], [-4 - pride + slip * 12 + p.eat * 30 + p.sad * 10 - p.hurt * 4, 0, slip * -7 + p.walk * wave(p, 3)], () => {
        k.soft(0.14, () => {
          k.ball([0, 1.2, -0.08], [0.48, 0.54, 0.5], drakeVest)
          k.ball([0, 1.6, 0.14], [0.42, 0.42, 0.4], chestnut)
          k.limb([0, 1.06, -0.36], [0, 1.1, -0.82], 0.3, 0.12, tailBlack)
        })
        drakeTail(k, p)
        k.both((side) => {
          const spread = Math.max(p.cast, p.joy * 0.8, slip * 0.85, upset, p.hurt * 0.55)
          k.at({ pos: [0.42, 1.78, 0], rot: [0, mix(76, 14, spread), mix(-52, 24, spread) + wave(p, 2 + spread * 8, side * 0.06) - p.sad * 10] }, () => k.plate(WING, 0.09, wingGrey, { round: 0.045 }))
        })
        sash(k, p, Math.max(slip, p.cast * 0.7, upset * 0.8, p.walk * 0.3))
        const crane = p.eat * 40 + p.sleep * 24 + p.sad * 26 - pride * 0.8 - p.hurt * 10 - slip * 10 - tripping * 34 - floored * 46
        about(k, [0, 1.86, 0.12], [0, -p.sleep * 0.16 - p.sad * 0.08, 0], [crane, 0, wave(p, 1.4, 0.2) + p.hurt * 10], () => drakeHead(k, p, slip + p.hurt + upset))
      })
    })
    if (upset) strayFeather(k, floored ? [0.5, 1.5, 0.3] : [0.72, 2.2, -0.3])
    if (floored) k.at({ pos: [0.86, 0.96, -0.7], rot: [40, 30, 50] }, () => oldBoot(k))
    if (p.cast) drops(k, [[-0.9, 1.5, 0.6, 0.11], [1.1, 1.9, 0.2, 0.11], [-0.7, 2.2, 0.1, 0.08], [0.9, 2.5, -0.3, 0.08], [0.6, 0.7, 0.9, 0.1]])
  },
}
const webFootAt = (k: Rig, foot: V3) => k.at({ pos: foot, rot: [50, 0, 0] }, () => webbedFoot(k))
const strayFeather = (k: Rig, pos: V3) => k.at({ pos, rot: [0, 34, 50], scale: 0.32 }, () => k.plate(PLUME, 0.08, speculum, { round: 0.03 }))

function drakeTail(k: Rig, p: Pose) {
  const perk = p.joy * 0.14 + p.cast * 0.1 - p.sad * 0.2
  for (const x of [-0.16, 0, 0.16]) k.cone([x, 1.1, -0.72], [x * 2, 1.18 + perk, -1.24], 0.13, starched)
  // The curl every drake is proud of
  for (const [x, size] of [[-0.05, 1], [0.1, 0.8]] as const) k.tube(curve([[x, 1.22, -0.7], [x, 1.46 + perk, -0.86], [x, 1.62 * size + 0.1 + perk, -0.74], [x, 1.52 + perk, -0.56], [x, 1.42 + perk, -0.62]], 3), 0.075, 0.035, tailBlack)
}

function drakeHead(k: Rig, p: Pose, shaken: number) {
  k.soft(0.1, () => {
    k.limb([0, 1.88, 0.1], [0, 2.4, 0.1], 0.22, 0.2, bottleGreen)
    k.ball([0, 2.54, 0.16], [0.32, 0.31, 0.35], bottleGreen)
  })
  k.ring([0, 1.98, 0.1], 0.215, 0.06, starched)
  k.both(() => k.plate([[0, 0], [0.18, 0.02], [0.13, -0.17]], 0.05, starched, { pos: [0.02, 2.0, 0.32], rot: [-8, 16, -10], round: 0.02 }))
  const open = p.strike || p.joy || p.cast || shaken ? 1 : 0
  k.soft(0.05, () => {
    k.ball([0, 2.5, 0.5], [0.15, 0.09, 0.16], drakeBill)
    k.ball([0, 2.47, 0.7], [0.17, 0.06, 0.18], drakeBill)
  })
  k.ball([0, 2.42 - open * 0.08, 0.62], [0.13, 0.045, 0.2], open ? billDark : drakeBill)
  k.box([0.06, 2.555, 0.62], [0.12, 0.03, 0.045], 0.02, plaster, [12, 0, 24])
  k.both(() => k.eye([0.21, 2.62, 0.4], [0.62, 0.06, 1], shaken ? [0.13, 0.15] : [0.105, 0.115], { style: shaken ? 'bold' : p.strike || p.wind ? 'angry' : 'calm', iris: '#8a5a2a', dark: '#191430', look: [0, p.sad * -0.5] }))
  const spring = wave(p, 7, 0.15) + p.hurt * 40 + p.strike * -34 + p.joy * 14 - p.sad * 46 - p.sleep * 30 + p.walk * wave(p, 14)
  k.at({ pos: [0.03, 2.8, 0.06], rot: [0, 34, -4 - spring] }, () => k.plate(BENT, 0.05, wrongFeather, { round: 0.03 }))
  k.wear([0, 2.56, 0.14], [0.33, 0.32, 0.36])
}

export const SHORES_C: Creature[] = [aspicle, cobrrra, chinchillow, eiderdowager, waddlet, mallardroit]
