import { add, scale, type V2, type V3 } from '../kit/math.ts'
import { paint, wave, type Creature, type Pose, type Rig } from '../kit/rig.ts'
import { spoon } from './spark.ts'
import { steady } from './stone.ts'

const TAU = Math.PI * 2
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
const around = (count: number, build: (angle: number, i: number) => void) => steps(count).slice(0, -1).forEach((t, i) => build(t * 360, i))

const cancelLean = (k: Rig, p: Pose, build: () => void) => k.at({ rot: [p.wind * 9 + p.hurt * 14 - p.strike * 16 - p.walk * 5 - p.eat * 7 - p.sad * 4 + p.joy * 4, 0, 0] }, build)
const about = (k: Rig, joint: V3, shift: V3, rot: V3, build: () => void) => {
  const still = [...shift, ...rot].every((value) => !value)
  if (still) build()
  else k.at({ pos: add(joint, shift), rot }, () => k.at({ pos: scale(joint, -1) }, build))
}

const cold = { shade: '#4468c8', contrast: 1.15 }
const snow = paint('#eef3fb', cold)
const ice = paint('#8fd6f2', { gloss: 0.55, contrast: 1.15 }, ([, y]) => (y > 0.62 ? iceTip : null))
const iceTip = paint('#e2f9ff', { gloss: 0.5 })
const sable = paint('#2d2745', { gloss: 0.2 })
const nose = paint('#d9788c', { gloss: 0.4 })
const coat = paint('#c98b5e', {}, ([, y, z]) => (y < -0.28 + z * 0.1 ? snow : null))
const bib = paint('#c98b5e', {}, ([, y, z]) => (z > 0.05 + y * 0.3 ? snow : null))
const mask = paint('#c98b5e', {}, ([x, y, z]) => (z > -0.2 && y < 0.06 + Math.abs(x) * 0.5 ? snow : null))
const russet = paint('#c98b5e')
const buttonRed = paint('#d8455a', { gloss: 0.4 })
const buttonGold = paint('#efb43e', { gloss: 0.5 })
const buttonBlue = paint('#4a86d8', { gloss: 0.4 })
const button = (k: Rig, pos: V3, tone: typeof snow) => k.at({ pos }, () => {
  k.ball([0, 0, 0], [0.13, 0.045, 0.13], tone)
  k.both(() => k.ball([0.04, 0.035, 0], [0.024, 0.02, 0.024], sable))
})
// All of it was only borrowed
function borrowed(k: Rig) {
  button(k, [0.72, 0.05, 0.62], buttonRed)
  button(k, [-0.62, 0.05, 0.86], buttonGold)
  button(k, [0.98, 0.05, 0.1], buttonBlue)
  spoon(k, [0.34, 0.05, 1.42], [84, 58, 0])
}

// Slim stoat with an ice collar
const erminkle: Creature = {
  id: 'erminkle', size: 0.82, head: { at: [0, 1.5, 0.45], r: 0.72 },
  build(k, p) {
    const bowing = p.special === 0.5
    const over = p.special === 1
    const lying = p.sleep + p.rest
    const step = p.strike * 0.3 - p.wind * 0.12
    const flick = wave(p, 0.12) * (1 - p.sleep * 0.8)
    const low = p.sleep * 0.24 + p.rest * 0.2 + (bowing ? 0.24 : 0)
    const back = lying ? low : 0
    const [drop, out] = bowing ? [-1.0, 0.42] : over ? [-0.92, 0.52] : [-p.sleep * 0.96 - p.rest * 0.4, p.sleep * 0.34 + p.rest * 0.08]
    const head = (build: () => void, side = 1) => about(k, [0, 1.5, 0.45], [0, drop, out], [bowing ? 46 : over ? -14 : 0, 0, (p.sleep * 9 - p.rest * 8) * side], build)
    const wilt = p.sad * 34 + p.sleep * 18 - p.joy * 14
    if (over) borrowed(k)
    k.at(over ? { pos: [0, 0.98, 0], rot: [0, 0, 180] } : {}, () => {
      k.soft(0.12, () => {
        k.ball([0, 0.52 - low, 0.3], [0.25, 0.3, 0.3], bib)
        k.ball([0.1, 0.66 - low * 0.8, -0.16], [0.22, 0.24, 0.42], coat, [18, -14, 0])
        k.ball([0.26, 0.66 - back, -0.62], [0.23, 0.26, 0.4], coat, [-14, -18, 0])
        k.ball([0.4, 0.46 - back * 0.7, -0.98], [0.27, 0.3, 0.32], coat, [0, -18, 0])
        k.tube([[0, 0.7 - low, 0.36], [0, 1.0 + drop * 0.55, 0.42 + out * 0.6], [0, 1.3 + drop, 0.44 + out * 0.9]], 0.19, 0.17, snow)
      })
      head(() => k.soft(0.1, () => {
        k.ball([0, 1.5, 0.45], [0.36, 0.28, 0.37], mask)
        k.ball([0, 1.41, 0.76], [0.17, 0.12, 0.17], snow)
      }))
      k.both((side) => {
        const paw = side === -1 && !lying && !bowing ? 0.2 + wave(p, 0.04) + p.strike * 0.1 + p.eat * 0.3 + p.joy * 0.2 : 0
        const reach = lying * 0.24 + (bowing ? 0.3 : 0)
        k.tube([[0.15, 0.45 - low, 0.36], [0.2, 0.24 + paw * 0.6 - low * 0.5, 0.46 + step * 0.5 + paw * 0.5 + reach * 0.5], [0.2, 0.07 + paw, 0.46 + step + paw * 0.4 + reach]], 0.12, 0.08, snow)
        k.ball([0.2, 0.06 + paw, 0.52 + step + paw * 0.4 + reach], [0.1, 0.07, 0.14], snow)
        k.tube([[0.18 + side * 0.4, 0.38 - back * 0.5, -1.0], [0.24 + side * 0.4, 0.2, -0.86], [0.24 + side * 0.4, 0.07, -1.02 + lying * 0.2]], 0.17, 0.08, russet)
        k.ball([0.24 + side * 0.4, 0.06, -0.94 + lying * 0.24], [0.1, 0.07, 0.16], snow)
        head(() => {
          k.ball([0.29, 1.72 - p.sad * 0.05, 0.36], [0.12, 0.12, 0.06], russet, [0, 25, -30 - wilt])
          k.ball([0.29, 1.71 - p.sad * 0.05, 0.41], [0.06, 0.07, 0.04], nose, [0, 25, -30 - wilt])
          k.eye([0.19, 1.54, 0.74], [0.5, 0.05, 1], [0.1, 0.13], { style: p.rest ? 'calm' : 'bold', iris: k.skin ? '#4fae7c' : '#3f7fc4', look: [0, p.sad * -0.5] })
        }, side)
      })
      head(() => {
        k.ball([0, 1.44, 0.9], [0.06, 0.045, 0.04], nose)
        k.line([[-0.08, 1.34, 0.87], [0, 1.31, 0.89], [0.08, 1.34, 0.87]], '#6b4a5c')
      })
      const tilt = bowing ? 58 : over ? 74 : p.sleep * 62
      around(9, (angle, i) => k.at({ pos: [0, 1.14 + drop * 0.66, 0.36 + out * 0.7], rot: [14 + tilt, angle, 0] }, () => {
        const reach = (i % 2 ? 0.44 : 0.6) + p.cast * 0.16 + p.strike * 0.08
        k.cone([0, 0, 0.14], [0, (i % 2 ? -0.08 : 0.14) + p.cast * 0.1 - p.sad * 0.16, reach], 0.115, ice)
      }))
      // Round its own nose, or flat on the floor
      const floor = over ? 0.86 : 0.16
      const laid = lying || over
      const sag = p.sad * 0.5
      k.tube(laid ? [[0.48, 0.4 + floor * 0.3, -1.2], [0.84, floor + 0.04, -1.16], [1.02, floor, -0.8], [0.98, floor, -0.42]]
        : [[0.48, 0.52, -1.2], [0.6, 0.62 - sag * 0.4, -1.46], [0.66 + flick * 0.4, 0.92 - sag, -1.58], [0.64 + flick, 1.2 - sag * 1.4, -1.48 - sag * 0.4]], 0.13, 0.13, russet)
      k.tube(laid ? [[0.98, floor, -0.4], [0.82, floor, -0.02]] : [[0.64 + flick, 1.22 - sag * 1.4, -1.48 - sag * 0.4], [0.58 + flick * 1.5, 1.56 - sag * 2.4, -1.3 - sag * 0.8]], 0.15, 0.03, sable)
      head(() => k.wear([0, 1.52, 0.44], [0.37, 0.29, 0.37]))
    })
  },
}

const ruff = paint('#cfe0f8', { shade: '#4468c8', contrast: 1.2 })
const silk = paint('#4f7fd6', { gloss: 0.25 })
const silkSheen = paint('#4f7fd6', { gloss: 0.2 }, ([x, y]) => (y > 0.02 + Math.sin(x * 6) * 0.05 ? silkLight : null))
const silkLight = paint('#8db4f0')
const streamer = (length: number, width: number, phase: number): V2[] => {
  const line = steps(7).map((t): V2 => [t * length, Math.sin(t * 5 + phase) * 0.13 * (0.3 + t) - t * t * length * 0.35])
  const half = (t: number) => width * (0.6 + t * 0.6)
  return [...line.map(([x, y], i): V2 => [x, y + half(i / 7)]), [length * 0.88, line[7]![1]], ...line.map(([x, y], i): V2 => [x, y - half(i / 7)]).reverse()]
}

const summer = paint('#c98b5e', {}, ([, , z]) => (z > 0.5 ? snow : null))
const paper = paint('#fdf6e4', { shade: '#8a80b8' })
const written = paint('#fdf6e4', { shade: '#8a80b8' }, ([x, y]) => (Math.abs(x) < 0.15 - (Math.floor(y * 9 + 40) % 3) * 0.03 && ((y * 9 + 40) % 1) < 0.34 ? inkBlue : null))
const inkBlue = paint('#4a62a8')
const lens = paint('#c4eefb', { gloss: 0.8 })
// You are on it
function guestList(k: Rig, p: Pose) {
  const fall: V3[] = [[0.42, 1.92, 0.74], [0.42, 1.4, 0.8 + wave(p, 0.03)], [0.42, 0.84, 0.82 + wave(p, 0.04, 0.2)], [0.42, 0.34, 0.88], [0.44, 0.1, 1.06], [0.5, 0.1, 1.24]]
  fall.slice(1).forEach(([x, y, z], i) => {
    const [, top, near] = fall[i]!
    const long = Math.hypot(top - y, z - near)
    k.plate([[-0.21, -long / 2 - 0.02], [0.21, -long / 2 - 0.02], [0.21, long / 2 + 0.02], [-0.21, long / 2 + 0.02]], 0.03, written, { pos: [x, (top + y) / 2, (near + z) / 2], rot: [(Math.atan2(near - z, top - y) * 180) / Math.PI, 0, 0] })
  })
  k.limb([0.28, 0.17, 1.26], [0.72, 0.17, 1.26], 0.1, 0.1, paper)
}

// Courtly ermine wound in ribbon
const erminence: Creature = {
  id: 'erminence', size: 0.93, gait: 'drift', head: { at: [0, 2.3, 0.2], r: 0.9 },
  build(k, p) {
    const fetching = p.special === 0.5
    const reading = p.special === 1
    const fur = k.skin ? summer : snow
    const sway = wave(p, 0.04) * (1 - p.sleep * 0.6)
    const spine = (t: number): V3 => [Math.sin(t * Math.PI * 1.4) * 0.17 + sway * t, 0.5 + t * 1.5, -0.06 + t * 0.12]
    k.soft(0.14, () => {
      k.ball([0, 0.42, -0.08], [0.4, 0.38, 0.42], fur)
      k.tube(steps(4).map(spine), 0.33, 0.2, fur)
      k.both(() => k.ball([0.24, 0.1, 0.26], [0.14, 0.1, 0.26], snow))
    })
    const droop = p.sad * 30 + p.sleep * 16 - p.joy * 10
    k.at({ pos: [sway, 2.4, 0.18], rot: [p.strike * 14 - p.wind * 6 + (reading ? 8 : 0), reading ? 10 : 0, -p.rest * 7 + p.sleep * 5] }, () => {
      k.soft(0.1, () => {
        k.ball([0, 0.08, 0], [0.34, 0.33, 0.34], fur)
        k.ball([0, -0.02, 0.28], [0.17, 0.13, 0.2], snow)
      })
      k.both(() => {
        k.ball([0.26, 0.36 - p.sad * 0.05, -0.06], [0.13, 0.17, 0.06], fur, [0, 20, -26 + wave(p, 4) - p.hurt * 30 - droop])
        k.ball([0.265, 0.35 - p.sad * 0.05, -0.01], [0.07, 0.1, 0.04], nose, [0, 20, -26 + wave(p, 4) - p.hurt * 30 - droop])
        k.eye([0.18, 0.11, 0.29], [0.5, 0.05, 1], [0.115, 0.145], { style: 'calm', iris: k.skin ? '#4fae7c' : '#3f7fc4', tilt: 6, look: [0, p.sad * -0.5 - (reading ? 0.4 : 0)] })
      })
      if (reading) {
        k.at({ pos: [-0.24, 0.12, 0.42], rot: [90, 0, 0] }, () => k.at({ rot: [0, 0, 26] }, () => k.ring([0, 0, 0], 0.2, 0.045, lens)))
        k.eye([-0.26, 0.12, 0.46], [-0.42, 0.02, 1], [0.17, 0.2], { style: 'calm', iris: k.skin ? '#4fae7c' : '#3f7fc4', tilt: 6 })
      }
      k.wear([0, 0.05, 0], [0.33, 0.31, 0.33])
      k.ball([0, 0.03, 0.47], [0.06, 0.045, 0.04], nose)
      k.ball([0, 0.33, 0.24], [0.06, 0.08, 0.04], ice)
    })
    around(11, (angle) => k.at({ pos: [sway, 2.0, 0.06], rot: [0, angle + 16, 0] }, () => {
      k.ball([0, 0, 0.3], [0.17, 0.15, 0.2], ruff)
      k.cone([0, -0.06, 0.32], [0, -0.28 - p.sad * 0.1, 0.55 + p.cast * 0.1 - p.sad * 0.1], 0.14, k.skin ? ice : ruff)
    }))
    steps(26).forEach((t) => {
      const [x, y, z] = spine(0.06 + t * 0.7)
      k.at({ pos: [x, y, z], rot: [0, t * 820 + 150, 0] }, () => {
        const wide = 0.4 - t * 0.12
        k.plate([[-wide * 0.34, -0.1], [wide * 0.34, -0.06], [wide * 0.34, 0.1], [-wide * 0.34, 0.06]], 0.03, silk, { pos: [0, 0, wide], rot: [-6, 0, 0] })
      })
    })
    k.both((side) => {
      k.plate([[0, 0], [0.38, 0.22], [0.4, -0.12]], 0.07, silk, { pos: [0.08, 1.5, -0.3], rot: [0, 0, wave(p, 5)] })
      k.plate(streamer(1.25, 0.11, p.t * TAU + side), 0.04, silkSheen, { pos: [0.08, 1.46, -0.32], rot: [0, 38 - p.strike * 20, -14 + wave(p, 5, 0.2) + p.cast * 26 + p.walk * 16 - (p.sleep + p.sad) * 34 - p.rest * 16] })
    })
    k.ball([0, 1.5, -0.32], [0.09, 0.09, 0.07], silkLight)
    k.tube(fetching ? [[0.2, 1.76, 0.04], [0.52, 1.5, 0.2], [0.44, 1.62, 0.6]] : reading ? [[0.2, 1.76, 0.04], [0.6, 1.62, 0.3], [0.44, 1.9, 0.66]]
      : [[0.2, 1.76, 0.04], [0.52, 1.48, -0.08], [0.3, 1.24 + p.cast * 0.2, -0.3 + p.strike * 0.2]], 0.12, 0.08, fur)
    // Asleep at its post, hands folded
    const folded = p.sleep + p.rest * 0.4
    k.tube([[-0.2, 1.78, 0.1], [-0.52, 1.54 - folded * 0.06, 0.24 + folded * 0.1], reading ? [-0.5, 2.2, 0.56] : [-0.72 + folded * 0.6, 1.72 + p.cast * 0.3 - p.wind * 0.1 - folded * 0.36 - p.sad * 0.2, 0.45 + p.strike * 0.4 + folded * 0.12]], 0.12, 0.08, fur)
    if (fetching) {
      k.limb([0.22, 1.72, 0.7], [0.72, 1.72, 0.62], 0.11, 0.11, paper)
      k.ring([0.47, 1.72, 0.66], 0.115, 0.035, silk, [0, 0, 90])
    }
    if (reading) guestList(k, p)
    else k.at({ pos: [-0.74 + folded * 0.6, 2.1 + wave(p, 0.05) + p.cast * 0.35 - folded * 0.4 - p.sad * 0.24, 0.5 + p.strike * 0.5 + folded * 0.16], rot: [0, p.t * 60, 0], scale: 1.15 + p.cast * 0.5 }, () => {
      k.cone([0, 0, 0], [0, 0.26, 0], 0.11, ice)
      k.cone([0, 0, 0], [0, -0.2, 0], 0.11, ice)
    })
    const hang = p.sad * 0.4 + p.sleep * 0.5
    k.tube([[0, 0.3, -0.4], [0.3, 0.2, -0.8], [0.75, 0.35 - hang * 0.3, -0.95], [0.95 + wave(p, 0.06), 0.8 - hang, -0.85]], 0.17, 0.13, fur)
    k.tube([[0.95 + wave(p, 0.06), 0.84 - hang, -0.85], [0.85 + wave(p, 0.12), 1.25 - hang * 1.8, -0.8 + hang * 0.5]], 0.16, 0.03, sable)
  },
}

const gold = paint('#eab443', { gloss: 0.5 })
const lamplight = paint('#ffe08a', { glow: true })
const ermine = ([x, y]: V3) => (y < -1.42 ? (Math.hypot((x - 0.06) / 0.035, (y + 1.55) / 0.07) < 1 ? sable : snow) : y < -1.36 ? gold : null)
const robe = paint('#4a6cc4', { gloss: 0.15 }, (u) => ermine(u) ?? (Math.abs(u[1] + 1.05 + Math.abs(u[0]) * 1.2) < 0.045 ? silkLight : null))
const robeFold = paint('#3c58ad', { gloss: 0.15 }, ermine)
const drift = paint('#eef3fb', cold, ([x, , z]) => (Math.hypot(((((x * 3 + 9) % 1) + 1) % 1) - 0.5, (((z * 3 + 9) % 1) + 1) % 1 - 0.5) < 0.16 ? sable : null))

const KNIT = ['#d8455a', '#efb43e', '#3f9d6a', '#4a86d8'].map((color) => paint(color, { grain: 0.1 }))
const vest = paint('#d8455a', { grain: 0.1 }, ([x, y, z]) => {
  const zigzag = Math.abs((((Math.atan2(x, z) * 3.4) % 1) + 1) % 1 - 0.5) * 0.34
  return KNIT[(((Math.floor((y + zigzag) * 3.6) % 4) + 4) % 4)]!
})
const crown = (k: Rig) => {
  k.ring([0, 0.31, -0.02], 0.25, 0.05, gold, [-6, 0, 0])
  around(7, (angle, i) => k.at({ pos: [0, 0.31, -0.02], rot: [-6, angle, 0] }, () => k.cone([0, 0, 0.24], [0, i === 0 ? 0.62 : 0.4, 0.32], 0.08, ice)))
  k.ball([0, 0.33, 0.25], 0.06, lamplight)
}

// Ermine sovereign in robe and icicle crown
const rimeregent: Creature = {
  id: 'rimeregent', size: 1, gait: 'drift', head: { at: [0, 2.6, 0.25], r: 1.05 },
  build(k, p) {
    const secret = p.special === 0.5
    const shown = p.special === 1
    const thrust = p.strike * 0.5 - p.wind * 0.15
    const sink = p.sleep * 0.16 + p.rest * 0.1
    const fur = k.skin ? summer : snow
    const opened = (angle: number) => {
      const front = angle < 180 ? angle : angle - 360
      return front + Math.sign(front) * 76 * (1 - Math.abs(front) / 180)
    }
    steady(k, p, rimeregent.head, () => k.at({ pos: [0, -sink, p.eat * -0.06] }, () => {
      k.soft(0.14, () => {
        k.tube([[0, 0.4, 0.05], [0, 1.2, 0.05], [0, 2.1, 0.12]], 0.42, 0.2, snow)
      })
      // Somebody knitted it, and it has never told anyone
      if (shown) k.limb([0, 0.66, 0.1], [0, 1.7, 0.14], 0.6, 0.36, vest)
      around(14, (step, i) => k.at({ rot: [0, shown ? opened(step + 13) : step + 13 + (step < 180 ? 14 : -14) * (1 - Math.abs(180 - step) / 180), 0] }, () => {
        k.plate([[-0.07, 0], [0.07, 0], [0.24, -1.7], [-0.24, -1.7]], 0.05, i % 2 ? robe : robeFold, { pos: [0, 1.86, 0.2], rot: [-21 + wave(p, 1.5, i / 7) - p.cast * 4 + p.walk * wave(p, 2, i / 7), 0, 0] })
      }))
      const gathered = p.sleep + p.rest + p.walk + p.eat + p.sad + p.joy + p.special ? 0.8 : 1
      cancelLean(k, p, () => k.at({ pos: [0, sink, 0], scale: [1, 1, gathered] }, () => k.soft(0.2, () => {
        k.ball([0, 0.26, -0.72], [0.68, 0.3, 0.5], snow)
        k.ball([0, 0.12, -1.0], [0.74, 0.14, 0.6], drift)
        k.ball([0.12, 0.1, -1.5], [0.6, 0.12, 0.5], drift)
        k.both(() => k.ball([0.45, 0.1, -1.7], [0.26, 0.12, 0.26], snow))
      })))
      steps(8).forEach((t, i) => {
        const angle = (t - 0.5) * 190
        k.at({ pos: [0, 1.95, -0.08], rot: [-14, 0, -angle] }, () => {
          const long = (i % 2 ? 0.82 : 1.04) + p.cast * 0.12
          k.plate([[-0.09, 0.2], [0.09, 0.2], [0.13, long * 0.66], [0, long], [-0.13, long * 0.66]], 0.05, i % 2 ? iceTip : iceSheet)
        })
      })
      around(9, (angle) => k.at({ pos: [0, 1.94, 0.1], rot: [0, angle + 20, 0] }, () => k.ball([0, 0, 0.27], [0.15, 0.13, 0.16], snow)))
      const bow = p.sleep * 22 + p.eat * 18 + p.sad * 16 - p.joy * 8 - (shown ? 6 : 0)
      k.at({ pos: [0, 2.38, 0.24], rot: [p.strike * 10 - p.wind * 6 + bow, secret ? 58 : 0, p.sleep * 5 - p.rest * 6] }, () => {
        k.soft(0.1, () => {
          k.ball([0, 0.06, 0], [0.33, 0.34, 0.33], fur)
          k.ball([0, -0.06, 0.28], [0.15, 0.13, 0.2], snow)
        })
        k.both(() => {
          k.plate([[-0.09, 0], [-0.11, 0.18], [0, 0.32], [0.11, 0.18], [0.09, 0]], 0.06, fur, { pos: [0.29, 0.22, -0.06], rot: [0, 20, -48 - p.sad * 30 - p.sleep * 14 + p.joy * 10] })
          k.eye([0.17, 0.09, 0.29], [0.5, 0.05, 1], [0.1, 0.1], { style: secret || shown ? 'bold' : 'calm', iris: '#e8a92e', tilt: shown ? 0 : 14 - p.sad * 24, look: [secret ? 0.6 : 0, p.sad * -0.5] })
        })
        k.ball([0, 0, 0.47], [0.06, 0.045, 0.04], nose)
        if (!p.sleep) crown(k)
        k.wear([0, 0.09, -0.01], [0.35, 0.36, 0.34])
      })
      k.ball([0, 1.78, 0.36], 0.09, lamplight)
      k.at({ pos: [0, 1.04, -0.565 - p.cast * 0.06], rot: [-21, 180, 0] }, () => {
        for (const angle of [0, 60, 120]) k.at({ rot: [0, 0, angle] }, () => {
          k.limb([0, -0.38, 0], [0, 0.38, 0], 0.035, 0.035, iceTip)
          for (const end of [-1, 1]) k.both(() => k.limb([0, 0.2 * end, 0], [0.12, 0.32 * end, 0], 0.028, 0.028, iceTip))
        })
        k.ball([0, 0, 0.02], 0.08, lamplight)
      })
      if (secret) k.tube([[-0.3, 1.66, 0.12], [-0.52, 1.3, 0.34], [-0.12, 1.42, 0.62]], 0.14, 0.09, robeFoldPlain)
      else k.tube([[-0.3, 1.66, 0.12], [-0.62, 1.36, 0.3], [-0.72, 1.32 + p.cast * 0.3, 0.6 + thrust]], 0.14, 0.09, robeFoldPlain)
      k.ball(secret ? [-0.08, 1.44, 0.66] : [-0.72, 1.34 + p.cast * 0.3, 0.66 + thrust], 0.11, fur)
      // The staff can stand by itself
      k.at({ pos: p.special ? [-0.98, 1.34, 0.3] : [-0.74, 1.34 + p.cast * 0.3 + sink, 0.7 + thrust], rot: [p.strike * 40 - p.wind * 14, 0, 4] }, () => {
        k.limb([0, -1.2, 0], [0, 0.95, 0], 0.045, 0.045, gold)
        k.ball([0, 1.16, 0], 0.15 + p.cast * 0.04, lamplight)
        around(4, (angle) => k.at({ pos: [0, 0.96, 0], rot: [0, angle + 45, 0] }, () => k.cone([0, 0, 0.1], [0, 0.44, 0.24], 0.07, ice)))
        // Off, as in any house
        if (p.sleep) k.at({ pos: [0.12, 0.4, 0.02], rot: [0, 0, 16] }, () => crown(k))
      })
      if (secret) k.tube([[0.3, 1.66, 0.12], [0.56, 1.3, 0.3], [0.16, 1.3, 0.62]], 0.14, 0.09, robeFoldPlain)
      else if (shown) k.tube([[0.3, 1.66, 0.12], [0.7, 1.42, 0.24], [0.84, 1.2, 0.56]], 0.14, 0.09, robeFoldPlain)
      else k.tube([[0.3, 1.66, 0.12], [0.62, 1.38, 0.2], [0.6, 1.2 + p.cast * 0.6, 0.45 + p.cast * 0.1]], 0.14, 0.09, robeFoldPlain)
      k.ball(secret ? [0.12, 1.32, 0.66] : shown ? [0.86, 1.2, 0.62] : [0.6, 1.2 + p.cast * 0.6, 0.52 + p.cast * 0.1], 0.1, fur)
    }))
  },
}
const iceSheet = paint('#8fd6f2', { gloss: 0.3 }, ([x, y]) => (Math.abs(x) < 0.02 || y > 0.86 ? iceTip : null))
const robeFoldPlain = paint('#3c58ad', { gloss: 0.15 })

const cocoa = paint('#7d5a48', { grain: 0.06 })
const lockTip = ([, y]: V3) => (y > 0.72 ? iceTip : null)
const lockDark = paint('#7d5a48', { contrast: 1.1 }, lockTip)
const lockLight = paint('#9a7258', { contrast: 1.1 }, lockTip)
const lockLightPlain = paint('#9a7258', { contrast: 1.1 })
const muzzle = paint('#e8c3ae')
const horn = paint('#efe2c8', { gloss: 0.3 }, ([, y]) => (y < 0.2 ? cocoa : null))
const hoofStone = paint('#5b5a72', { grain: 0.1 })

const mustard = paint('#e0a63a', { grain: 0.06 })
// Rows of lozenges, as in the good room
const carpet = (ground: string, wool: string, heart: string) => {
  const [diamond, middle] = [paint(wool, { grain: 0.06 }), paint(heart, { grain: 0.06 })]
  return paint(ground, { grain: 0.06 }, ([x, y, z]) => {
    const [column, row] = [(((Math.atan2(x, z) * 1.6) % 1) + 1) % 1 - 0.5, (((y * 1.9) % 1) + 1) % 1 - 0.5]
    const far = Math.abs(column) + Math.abs(row)
    return far < 0.14 ? middle : far < 0.34 ? diamond : far > 0.42 && far < 0.5 ? diamond : null
  })
}
const calfCarpet = carpet('#a3283a', '#e0a63a', '#fdeecb')
const roadCarpet = carpet('#8a1f36', '#d9992f', '#fdeecb')
const tassel = (k: Rig, [x, y, z]: V3, size: number) => {
  k.ball([x, y + 0.1 * size, z], 0.085 * size, mustard)
  k.cone([x, y - 0.13 * size, z], [x, y + 0.12 * size, z], 0.1 * size, iceTip)
}
const mittenWool = paint('#d8455a', { grain: 0.12 })
// It says sorry to each of them
function fallenOut(k: Rig) {
  spoon(k, [0.62, 0.05, 1.16], [86, 40, 0])
  button(k, [-0.74, 0.06, 0.96], buttonBlue)
  button(k, [0.24, 0.06, 1.42], buttonGold)
  k.at({ pos: [1.0, 0.09, 0.62], rot: [0, 30, 0] }, () => {
    k.ball([0, 0, 0], [0.15, 0.08, 0.2], mittenWool)
    k.ball([0.15, 0, -0.02], [0.06, 0.06, 0.11], mittenWool, [0, 34, 0])
    k.limb([0, 0, -0.2], [0, 0, -0.28], 0.11, 0.11, snow)
  })
}

// Yak calf that is mostly fringe
const yaklet: Creature = {
  id: 'yaklet', size: 0.78, head: { at: [0, 1.0, 0.3], r: 0.95 },
  build(k, p) {
    const shaking = p.special === 0.5
    const puffed = p.special === 1
    const low = p.sleep * 0.34 + p.rest * 0.28
    const wool = k.skin ? calfCarpet : cocoa
    const lean = p.rest * 9 + (shaking ? -9 : 0)
    if (puffed) fallenOut(k)
    k.at({ pos: [shaking ? -0.08 : 0, -low, 0], rot: [0, shaking ? 10 : 0, lean] }, () => {
      k.ball([0, 0.85, -0.05], [0.7, 0.62, 0.78], wool)
      k.ball([0, 1.22, 0.32], [0.46, 0.3, 0.42], wool)
      k.both((side) => {
        for (const z of [0.36, -0.42]) {
          const stamp = side * p.strike * 0.15
          const tucked = low * (z > 0 ? 0.9 : 0.4)
          k.limb([0.3, 0.42 + low * 0.3, z], [0.3, 0.16 + low, z + stamp + tucked], 0.17, 0.13, lockLightPlain)
          k.limb([0.3, 0.1 + low, z + 0.02 + stamp + tucked], [0.3, 0.05 + low, z + 0.05 + stamp + tucked], 0.12, 0.13, hoofStone)
        }
        k.tube([[0.38, 1.3, 0.32], [0.56, 1.44, 0.36], [0.62, 1.66, 0.34]], 0.11, 0.04, horn)
        k.plate([[0, 0.08], [0.28, 0.1], [0.42, -0.06], [0.24, -0.14], [0, -0.08]], 0.07, lockLight, { pos: [0.52, 1.14, 0.34], rot: [0, 10, -14 + wave(p, 7) - p.hurt * 25 - p.sad * 26 - p.sleep * 16 + p.joy * 22 + (p.special ? 34 : 0)] })
      })
      // Straight out, like a wet dog, then like a brush
      const [flung, twist] = shaking ? [0.72, 0.34] : puffed ? [0.62, 0] : [p.joy * 0.3, 0]
      const ends: V3[] = []
      for (const [count, y, wide, long, lag] of [[15, 0.78, 0.68, 0.6, 0], [13, 1.12, 0.56, 0.62, 0.15]] as const) around(count, (angle, i) => {
        const front = Math.abs(((angle + 180) % 360) - 180) < 40
        if (front) return
        const end: V3 = [wave(p, 0.04, i / 5 + lag) + twist, -Math.min(long, y - low - 0.06) * (1 - flung * 1.1), wide * 1.16 + p.wind * 0.05 + flung * 0.62 + low * 0.3]
        k.at({ pos: [wave(p, 0.015, lag), y, -0.05], rot: [0, angle, 0] }, () => k.limb([0, 0, wide * 0.92], end, 0.17, 0.045, i % 2 ? lockDark : lockLight))
        const turn = (angle * Math.PI) / 180
        if (i % 2) ends.push([Math.cos(turn) * end[0] + Math.sin(turn) * end[2], y + end[1], Math.cos(turn) * end[2] - Math.sin(turn) * end[0] - 0.05])
      })
      k.ball([0, 0.66, 0.74], [0.3, 0.21, 0.2], muzzle)
      k.both(() => {
        k.ball([0.12, 0.72, 0.92], [0.045, 0.035, 0.03], sable)
        k.eye([0.27, 0.93, 0.72], [0.35, 0.05, 1], [0.13, 0.15], { style: 'bold', iris: '#4a86c4', look: [0, puffed ? -0.6 : 0] })
      })
      k.line([[-0.09, 0.56, 0.93], [0, 0.53, 0.94], [0.09, 0.56, 0.93]], '#6b3f3c')
      for (const [x, long, tone] of [[-0.44, 0.62, 1], [-0.24, 0.36, 0], [0, 0.42, 1], [0.22, 0.34, 0], [0.44, 0.6, 1]] as V3[]) {
        const swing = wave(p, 0.03, x) + p.strike * 0.05 + (shaking ? 0.4 : 0) + (puffed ? x * 0.9 : 0)
        const blown = shaking ? 0.8 : puffed ? 1.5 : p.joy * 0.4
        k.limb([x * 0.3, 1.46, 0.2], [x * 0.9, 1.34, 0.6], 0.17, 0.16, tone ? cocoa : lockLightPlain)
        k.limb([x * 0.9, 1.34, 0.6], [x * 1.12 + swing, 1.34 - long * (1 - blown), 0.86 - Math.abs(x) * 0.35 + (p.special ? 0.12 : 0)], 0.16, 0.05, tone ? lockDark : lockLight)
      }
      for (const [x, tone] of [[-0.2, 0], [0, 1], [0.2, 0]] as V2[]) k.limb([x, 0.55, 0.55], [x * 1.1 + wave(p, 0.03, x) + twist * 0.5, 0.2 + low * 0.7, 0.72], 0.15, 0.05, tone ? lockDark : lockLight)
      k.tube([[0, 1.0, -0.75], [wave(p, 0.08), 0.9, -1.0], [wave(p, 0.16), 0.6, -1.08]], 0.08, 0.13, lockLight)
      if (k.skin) ends.forEach(([x, y, z]) => tassel(k, [x, Math.max(y, low + 0.17), z], 1))
      k.wear([0, 1.18, 0.33], [0.46, 0.32, 0.44])
    })
  },
}

const hide = paint('#54404f', { grain: 0.06 })
const shagDark = paint('#54404f', { contrast: 1.1 })
const shagLight = paint('#6e5462', { contrast: 1.1 })
const slate = paint('#77809a', { grain: 0.14 }, ([x, y, z]) => (Math.abs(Math.sin(y * 6 + x * 3 + z * 2)) < 0.12 ? sable : null))
const hornGreat = paint('#d8cfc4', { gloss: 0.35 }, ([, y]) => (Math.abs(((y * 3) % 1) - 0.5) > 0.42 ? shagLight : null))

const brick = paint('#b8604e', { grain: 0.1 }, ([x, y, z]) => ((y * 7 + 9) % 1 < 0.16 || (((x + z) * 5 + Math.floor(y * 7 + 9) * 0.5 + 9) % 1) < 0.12 ? mortar : null))
const mortar = paint('#e6d2c0')
const smoke = paint('#dfe4f2', { shade: '#8a90c8' })
const boot = paint('#7a4a36', { gloss: 0.2 })
const sock = paint('#d8455a')
const sockBlue = paint('#4a86d8')
const iron = paint('#3a3550', { gloss: 0.4 })
function innLantern(k: Rig, p: Pose) {
  k.at({ pos: [1.1, 0.36, 0.22], rot: [wave(p, 5), 0, wave(p, 5, 0.2)] }, () => {
    k.limb([0, 0, 0], [0, -0.16, 0], 0.025, 0.025, iron)
    k.cone([0, -0.28, 0], [0, -0.14, 0], 0.15, iron)
    k.ball([0, -0.4, 0], [0.13, 0.15, 0.13], lamplight)
    k.ring([0, -0.54, 0], 0.11, 0.03, iron)
  })
}
// A dry floor, warm breath, and several people
function guests(k: Rig, p: Pose) {
  k.ball([0, 0.56, -0.28], [0.98, 0.46, 1.16], lamplight)
  for (const [i, angle] of [-62, -18, 22, 52, 84, 118, -100, 160].entries()) k.at({ pos: [0, 0, -0.3], rot: [0, angle, 0] }, () => k.at({ pos: [0, 0, 1.2] }, () => k.both(() => {
    k.limb([0.09, 0.26, -0.1], [0.09, 0.12, 0], 0.055, 0.055, i % 2 ? sock : sockBlue)
    k.ball([0.1, 0.08 + (i === 3 ? Math.max(0, wave(p, 0.05)) : 0), 0.05], [0.075, 0.075, 0.13], boot)
  })))
  k.box([0.2, 2.26, -0.34], [0.16, 0.22, 0.16], 0.03, brick)
  for (const [i, size] of [0.09, 0.12, 0.15].entries()) {
    const rise = i + p.t
    k.ball([0.22 + Math.sin(rise * 2) * 0.06 + rise * 0.08, 2.54 + rise * 0.09, -0.36 - rise * 0.05], size * 0.8, smoke)
  }
}

// Broad yak carrying its own snowdrift
const shiveryak: Creature = {
  id: 'shiveryak', size: 0.95, head: { at: [0, 1.25, 1.0], r: 1.1 },
  build(k, p) {
    const dusky = p.special === 0.5
    const inn = p.special === 1
    const bow = p.sleep * 12 + p.eat * 20 + p.sad * 16 - p.joy * 8 + (dusky ? 6 : 0)
    const toss = p.strike * 16 - p.wind * 14 + wave(p, 1.5) + bow
    const low = p.sleep * 0.44 + p.rest * 0.34 + (dusky ? 0.3 : inn ? 0.14 : 0)
    const wool = k.skin ? roadCarpet : hide
    // Keeps the horns inside the picture
    const aside = p.eat ? -0.14 : p.sleep ? 0.18 : inn ? 0.1 : 0
    steady(k, p, shiveryak.head, () => k.at({ pos: [0, 0, aside] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 1.45 - low, 0.1], [0.92, 0.8, 0.8], wool)
        k.ball([0, 1.2 - low * 0.9, -0.75], [0.82, 0.68, 0.72], wool)
      })
      k.both((side) => {
        k.limb([0.5, 0.6 - low * 0.6, 0.35], [0.52, 0.16, 0.4 + side * p.strike * 0.2 + low * 0.7], 0.25, 0.24, shagDark)
        k.limb([0.5, 0.6 - low * 0.6, -0.95], [0.52, 0.16, -0.95], 0.25, 0.24, shagDark)
        k.box([0.52, 0.12, 0.45 + side * p.strike * 0.2 + low * 0.7], [0.27, 0.14, 0.28], 0.08, slate)
        k.box([0.52, 0.12, -0.92], [0.27, 0.14, 0.28], 0.08, slate)
      })
      if (inn) guests(k, p)
      const hem: V3[] = []
      around(24, (angle, i) => {
        const [x, z] = [Math.sin((angle * Math.PI) / 180), Math.cos((angle * Math.PI) / 180)]
        const spread = 1 + low * 0.2
        const drip: V3 = [x * 1.1 * spread + wave(p, 0.015, i / 6), Math.max(0.05, 0.2 + (i % 3) * 0.13 - p.cast * 0.1 - low) + (inn ? 0.36 : 0), -0.32 + z * 1.26 * spread]
        if (i % 2) k.cone([x * 0.9, 1.04 - low * 0.8, -0.32 + z * 1.06], drip, 0.15, ice)
        else k.limb([x * 0.82, 1.2 - low, -0.32 + z * 0.98], [x * 0.99 * spread, 0.66 - low + (inn ? 0.28 : 0), -0.32 + z * 1.15 * spread], 0.27, 0.13, i % 4 ? shagDark : shagLight)
        if (i % 2) hem.push(drip)
      })
      k.at({ pos: [0, -low, 0] }, () => k.soft(0.16, () => {
        k.ball([0, 2.08, 0.02], [0.66, 0.3, 0.6], snow)
        k.ball([0.05, 2.32, -0.12], [0.38, 0.24, 0.34], snow)
        k.ball([0, 1.8, -0.75], [0.62, 0.22, 0.52], snow)
        for (const [x, y, z] of [[0.72, 1.78, 0.1], [-0.72, 1.72, 0.05], [0.6, 1.5, -0.8], [-0.62, 1.54, -0.7], [0.3, 1.78, 0.62], [-0.25, 1.86, 0.6], [0.1, 1.48, -1.32]] as V3[]) k.ball([x, y, z], [0.17, 0.24, 0.17], snow)
      }))
      const face: { pos: V3; rot: V3 } = { pos: [0, 1.32 - low * 0.9 - p.sleep * 0.06, 0.85], rot: [toss, dusky || inn ? 10 : 0, p.rest * 6] }
      k.at(face, () => {
        k.soft(0.12, () => {
          k.ball([0, 0, 0.12], [0.46, 0.46, 0.42], wool)
          k.ball([0, -0.3, 0.4], [0.32, 0.25, 0.27], muzzleCold)
        })
        k.both(() => {
          k.tube([[0.34, 0.26, 0.08], [0.78, 0.22, 0.16], [1.1, 0.46, 0.22], [1.14, 0.86, 0.16]], 0.18, 0.05, hornGreat)
          k.plate([[0, 0.08], [0.24, 0.08], [0.36, -0.08], [0.2, -0.16], [0, -0.08]], 0.07, shagLight, { pos: [0.42, 0.02, 0.1], rot: [0, 10, -26 + wave(p, 6) - p.sad * 26 - p.sleep * 16 + p.joy * 24] })
          k.ball([0.12, -0.26, 0.65], [0.05, 0.045, 0.03], sable)
          k.eye([0.26, 0.02, 0.51], [0.35, 0, 1], [0.15, 0.14], { style: 'calm', iris: k.skin ? '#efb43e' : '#5cc4ea', tilt: 18 - p.sad * 26 })
          k.cone([0.12, -0.48, 0.42], [0.13, -0.86, 0.42], 0.08, ice)
        })
        k.cone([0, -0.5, 0.48], [0, -1.02, 0.46], 0.09, ice)
        for (const [x, long] of [[-0.42, 0.46], [-0.17, 0.16], [0.03, 0.22], [0.2, 0.14], [0.43, 0.46]] as V2[]) k.tube([[x * 0.4, 0.5, 0.1], [x, 0.4, 0.42], [x * 1.12 + wave(p, 0.02, x), 0.4 - long, 0.58 - Math.abs(x) * 0.5]], 0.15, 0.05, x > 0 ? shagLight : shagDark)
      })
      k.tube([[0, 1.3 - low, -1.4], [wave(p, 0.08), 1.1 - low, -1.65], [wave(p, 0.16), 0.7 - low, -1.72]], 0.1, 0.17, shagLight)
      k.at(face, () => {
        if (p.special) innLantern(k, p)
        k.wear([0, 0.1, 0.1], [0.5, 0.5, 0.48])
      })
      if (k.skin) hem.forEach((end) => tassel(k, add(end, [0, 0.12, 0]), 1.25))
    }))
  },
}
const muzzleCold = paint('#c9b2ae')

const dusk = paint('#3b4488', { gloss: 0.1 }, ([x, y, z]) => (y < -0.5 ? underbelly : [[0.35, 0.3], [-0.25, 0.52], [-0.7, 0.18], [0.75, 0.05]].some(([a, b]) => Math.hypot(z - a!, y - b!) < 0.075 && Math.abs(x) > 0.2) ? star : null))
const duskPlain = paint('#3b4488', { gloss: 0.1 })
const star = paint('#dff3ff', { glow: true })
const underbelly = paint('#a9b6e6')
const cheek = paint('#dfe6fb', cold)
const AURORA = ['#4fe3a0', '#3fd6c4', '#4fa8ee', '#9a78ee', '#e47fd0'].map((color) => paint(color, { glow: true }))
const aurora = (tall: number) => paint('#4fe3a0', { glow: true }, ([x, y]) => AURORA[Math.min(4, Math.max(0, Math.floor((y / tall) * 5.4 + Math.sin(Math.floor(x * 14) * 2.4) * 0.55)))]!)
const curtain = (long: number, tall: number, phase: number): V2[] => [
  ...steps(5).map((t): V2 => [long * (1 - t), Math.sin(t * 6 + phase) * 0.06 - Math.sin(t * Math.PI) * 0.08]),
  ...steps(12).map((t, i): V2 => [t * long * 1.2 - 0.02 + (i % 2) * 0.05, tall * (0.4 + 0.6 * Math.sin(Math.PI * (0.1 + t * 0.78))) * (0.86 + 0.14 * Math.sin(t * 8 + phase)) - (i % 2) * tall * 0.12]),
]

const LIGHTS = AURORA.slice(0, 4)
const candle = paint('#ffc24a', { glow: true })
const candleHeart = paint('#fff3c0', { glow: true })
// There is a floor, for as long as it thinks so
const stepLight = (k: Rig, [x, y, z]: V3, i: number) => {
  k.ball([x, y - 0.15, z], [0.32, 0.04, 0.34], LIGHTS[i]!)
  k.ball([x, y - 0.12, z], [0.2, 0.035, 0.22], star)
  k.ring([x, y - 0.16, z], 0.46, 0.028, LIGHTS[(i + 1) % 4]!)
}

// Lynx trailing curtains of aurora
const borealynx: Creature = {
  id: 'borealynx', size: 1, head: { at: [0, 1.62, 1.12], r: 0.95 },
  build(k, p) {
    const crouching = p.special === 0.5
    const airborne = p.special === 1
    const lying = p.sleep + p.rest
    const stalk = p.strike * 0.35 - p.wind * 0.15
    const beat = p.t * TAU
    const low = p.sleep * 0.56 + p.rest * 0.46 + (crouching ? 0.32 : 0)
    // Fades when nobody is looking, or when it minds
    const dim = 1 - p.sleep * 0.56 - p.sad * 0.42 - p.rest * 0.2 - p.eat * 0.12
    const raised = (paw: number) => (airborne ? 0.3 + [0.26, 0, 0.12, 0.02][paw]! : 0)
    steady(k, p, borealynx.head, () => k.at({ pos: [0, 0, p.sleep ? -0.24 : p.rest || p.eat || p.sad ? -0.1 : 0] }, () => {
      k.at({ pos: [0, airborne ? 0.34 : -low, 0], rot: [airborne ? -5 : 0, 0, 0] }, () => k.soft(0.16, () => {
        k.ball([0, 1.0, 0.55], [0.36, 0.44, 0.46], dusk)
        k.ball([0.08, 0.98, -0.2], [0.28, 0.32, 0.78], dusk, [0, -6, 0])
        k.ball([0.18, 0.96, -1.0], [0.33, 0.4, 0.46], dusk)
        k.limb([0, 1.15, 0.7], [0, 1.42, 0.95], 0.27, 0.25, duskPlain)
      }))
      k.both((side) => {
        const [fore, hind] = side === 1 ? [raised(0), raised(1)] : [raised(2), raised(3)]
        const [split, tuck] = [side * 0.32 * (1 - lying * 0.8), low * 0.55]
        k.tube([[0.25, 0.85 - low + fore, 0.6], [0.28, 0.5 - low * 0.6 + fore, 0.56 + split * 0.625 + stalk + tuck * 0.6], [0.28, 0.12 + fore, 0.66 + split + stalk + tuck]], 0.17, 0.11, duskPlain)
        k.ball([0.28, 0.1 + fore, 0.77 + split + stalk + tuck], [0.17, 0.12, 0.21], cheek)
        k.tube([[0.32 + side * 0.17, 0.85 - low + hind, -1.05], [0.34 + side * 0.17, 0.5 - low * 0.4 + hind, -0.82 - side * 0.18], [0.34 + side * 0.17, 0.36 - low * 0.4 + hind, -1.24 - side * 0.18 + tuck * 0.4], [0.34 + side * 0.17, 0.12 + hind, -1.18 - side * 0.18 + tuck]], 0.22, 0.1, duskPlain)
        k.ball([0.34 + side * 0.17, 0.1 + hind, -1.08 - side * 0.18 + tuck], [0.16, 0.11, 0.21], cheek)
      })
      if (airborne) for (const [i, at] of [[0.28, 0.1 + raised(0), 1.12], [0.51, 0.1 + raised(1), -1.26], [-0.28, 0.1 + raised(2), 0.48], [-0.17, 0.1 + raised(3), -0.9]].entries()) stepLight(k, at as V3, i)
      const flare = p.cast * 0.35 + p.strike * 0.12
      const long = airborne ? 1.08 : dim
      const hung = (length: number, tall: number, phase: number) => curtain(length * long, (tall + flare) * dim, beat + phase)
      k.at({ pos: [0, airborne ? 0.27 : -low, 0] }, () => {
        k.plate(hung(1.5, 1.3, 0), 0.03, aurora((1.25 + flare) * dim), { pos: [-0.04, 1.42, 0.86], rot: [wave(p, 4), 76, -6] })
        k.plate(hung(0.8, 0.8, 2), 0.03, aurora((0.8 + flare) * dim), { pos: [0.26, 1.2, 0.84], rot: [22 + wave(p, 5, 0.2) + p.cast * 12, 70, 6] })
        k.plate(hung(0.9, 0.85, 3), 0.03, aurora((0.85 + flare) * dim), { pos: [-0.3, 1.2, 0.84], rot: [-20 + wave(p, 5, 0.2) - p.cast * 12, 86, 4] })
      })
      const bow = p.sleep * 16 + p.eat * 24 + p.sad * 18 - p.joy * 9 + (crouching ? 8 : airborne ? -8 : 0)
      const face: { pos: V3; rot: V3; scale: number } = {
        pos: [0, 1.55 - low * 1.1 + (airborne ? 0.38 : 0) - p.sleep * 0.24 - (p.eat + p.sad) * 0.12, 1.08 + p.sleep * 0.1 + (crouching ? 0.08 : 0)],
        rot: [p.strike * 12 - p.wind * 8 + bow, 0, p.sleep * 10 - p.rest * 8], scale: 1.18,
      }
      k.at(face, () => {
        const laid = p.sad * 30 + p.sleep * 14 - p.joy * 8
        k.soft(0.1, () => {
          k.ball([0, 0, 0], [0.39, 0.34, 0.36], duskPlain)
          k.both(() => k.ball([0.09, -0.12, 0.3], [0.13, 0.1, 0.12], cheek))
          k.ball([0, -0.2, 0.26], [0.1, 0.08, 0.1], cheek)
        })
        k.both(() => {
          k.plate([[-0.15, 0], [0.15, 0], [0.05, 0.4]], 0.08, duskPlain, { pos: [0.25, 0.22, -0.02], rot: [0, 15, -18 - p.hurt * 30 - laid] })
          k.plate([[-0.07, 0], [0.07, 0], [0.03, 0.22]], 0.03, underbelly, { pos: [0.255, 0.25, 0.05], rot: [0, 15, -18 - p.hurt * 30 - laid] })
          about(k, [0.25, 0.22, -0.02], [0, 0, 0], [0, 0, -laid], () => k.cone([0.37, 0.52, -0.02], [0.48, 0.76 + wave(p, 0.03), -0.08], 0.05, star))
          k.plate([[0, 0.14], [0.2, 0.06], [0.34, -0.14], [0.2, -0.13], [0.22, -0.36], [0.08, -0.24], [0, -0.34]], 0.07, cheek, { pos: [0.26, -0.06, 0.1], rot: [0, 32, 0] })
          k.eye([0.2, 0.06, 0.32], [0.45, 0.05, 1], [0.13, 0.12], { style: 'calm', iris: k.skin ? '#ffb52e' : '#35d694', tilt: 18 - p.sad * 22 })
        })
        k.ball([0, -0.04, 0.43], [0.07, 0.05, 0.04], nose)
        k.line([[-0.1, -0.2, 0.42], [0, -0.16, 0.45], [0.1, -0.2, 0.42]], '#262a5c')
      })
      const lash = wave(p, 5) + p.cast * 14 - (p.sleep + p.sad) * 26 - p.rest * 12 + p.joy * 8 - (airborne ? 9 : 0)
      k.at({ pos: [0.2, 1.1 - low * 0.8 + (airborne ? 0.3 : 0), -1.3], rot: [0, 50 - p.sleep * 84 + p.sad * 14, lash] }, () => {
        k.tube([[-0.1, 0, 0], [0.22, -0.02, 0], [0.6, 0.1, 0], [0.95, 0.42, 0], [1.15, 0.85, 0], [1.12, 1.25, 0]], 0.12, 0.05, duskPlain)
        k.plate(hung(1.25, 0.85, 1), 0.03, aurora((0.85 + flare) * dim), { pos: [0.62, 0.16, 0], rot: [6, 0, 58] })
        k.plate(hung(1.1, 0.6, 4), 0.03, aurora((0.6 + flare) * dim), { pos: [0.72, 0.2, 0.1], rot: [-20, 0, 50] })
      })
      k.at(face, () => {
        if (k.skin) k.both((side) => {
          const flicker = wave(p, 0.05, side * 0.2)
          k.cone([0.4, 0.58, -0.04], [0.42 + flicker * 0.4, 0.92 + flicker - p.strike * 0.1, -0.12], 0.09, candle)
          k.ball([0.43, 0.66, -0.03], [0.05, 0.08, 0.05], candleHeart)
        })
        k.wear([0, 0.02, 0], [0.4, 0.36, 0.37])
      })
    }))
  },
}

export const FROST: Creature[] = [erminkle, erminence, rimeregent, yaklet, shiveryak, borealynx]
