import type { V2, V3 } from '../kit/math.ts'
import { paint, tint, wave, type Creature, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
const lerp = (a: V3, b: V3, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as V3
const inHeart = (x: number, y: number) => (x * x + y * y - 1) ** 3 - x * x * y ** 3 < 0
// A point on an egg, by heading and height in degrees
const onEgg = ([x, y, z]: V3, [a, b, c]: V3, heading: number, height: number): V3 => {
  const [h, v] = [(heading * TAU) / 360, (height * TAU) / 360]
  return [x + a * Math.sin(h) * Math.cos(v), y + b * Math.sin(v), z + c * Math.cos(h) * Math.cos(v)]
}

const freckle = paint('#e8f29a')
const FRECKLES: V3[] = [[0.3, 0.86, 0.4], [-0.34, 0.8, 0.5], [0, 0.95, -0.2], [0.55, 0.7, -0.45], [-0.6, 0.66, -0.4], [0.1, 0.72, -0.7], [0.75, 0.55, 0.35], [-0.2, 0.4, -0.9], [0.45, 0.3, -0.85]]
const freckled = ([x, y, z]: V3) => (FRECKLES.some(([a, b, c]) => Math.hypot(x - a, y - b, z - c) < 0.12) ? freckle : null)
const frog = paint('#8bdc8a', { gloss: 0.25 })
const frogLimb = paint('#8bdc8a', { gloss: 0.25 }, ([, y]) => (y > 0.4 ? frogGlass : null))
const frogGlass = paint('#b9f3d8', { gloss: 0.4 })
const frogBack = paint('#8bdc8a', { gloss: 0.25 }, freckled)
const chin = paint('#dcf6c4', { gloss: 0.2 })
const toe = paint('#f7e08a', { gloss: 0.4 })
const pinkCheek = paint('#ff9db0')
// Veins that fork before they reach the rim
const PAD_VEINS = [-72, -34, 4, 42].map((degrees) => (degrees * TAU) / 360)
const padReach = (angle: number) => 0.9 + 0.12 * Math.max(0, Math.sin(angle)) ** 2 + 0.018 * Math.cos(angle * 11)
const lilyPad = (skin: string, vein: string, rim: string) => {
  const [veins, edge] = [paint(vein), paint(rim)]
  return paint(skin, { gloss: 0.1 }, ([x, y]) => {
    const [reach, angle] = [Math.hypot(x, y), Math.atan2(y, x)]
    if (reach > padReach(angle) - 0.035) return edge
    const off = Math.min(...PAD_VEINS.map((main) => Math.abs(angle - main))) * reach
    return Math.abs(off - Math.max(0, reach - 0.48) * 0.4) < 0.022 || reach < 0.1 ? veins : null
  })
}
const padHalf = lilyPad('#27836f', '#6cc79c', '#f07a9b')
const gullet = paint('#5a2140')
const dewdrop = paint('#dffaff', { gloss: 0.8 })
const PAD_HALF: V2[] = [[0.02, 0.02], ...steps(22).map((t): V2 => {
  const angle = (-90 + t * 166) * (TAU / 360)
  return [Math.max(0.02, Math.cos(angle) * padReach(angle)), Math.sin(angle) * padReach(angle)]
})]
const reed = paint('#d9ad5c', { gloss: 0.2 }, ([, y]) => (y > 0.86 ? reedNode : null))
const reedNode = paint('#a8743a')
const cattail = paint('#8f573c', { grain: 0.15 })
const reedLeaf = paint('#5fae5a')
const waterThread = paint('#9ff2ff', { glow: true })
const droplet = paint('#c8fbff', { glow: true })

const glare = paint('#ffffff', { glow: true })
const glassRim = paint('#e2fff2', { gloss: 0.5 })
const heartGlass = (beat: number, mood: string, left: number) => {
  const heart = paint(mood, { glow: true })
  const vein = paint(tint('#86d3c8', mood, 0.45))
  const size = (0.36 + beat * 0.07) * left
  return paint('#86d3c8', { gloss: 0.4 }, ([x, y, z]) => {
    if (z < 0 || Math.hypot(x, y) > 0.8) return glassRim
    if (left > 0 && inHeart((x * 0.98) / size, (y - 0.02) / size)) return heart
    return Math.abs(x - Math.sin(y * 9) * 0.05) < 0.04 && Math.abs(y) < 0.7 ? vein : null
  })
}

// Bow in its own frame: aims along +x, string through the origin
function reedBow(k: Rig, pull: number, loaded: boolean) {
  const arc = (s: number): V3 => [0.34 * (1 - s * s), s * 0.62, 0]
  k.tube(steps(8).map((t) => arc(1 - t * 2)), 0.048, 0.04, reed)
  k.limb(arc(1), [0.12, 0.86, 0], 0.068, 0.06, cattail)
  k.cone([0.12, 0.88, 0], [0.22, 1.02, 0], 0.03, reed)
  k.plate([[0, 0], [0.09, 0.12], [0.07, 0.36], [-0.05, 0.14]], 0.03, reedLeaf, { pos: [0.12, 0.36, 0.03], rot: [0, 0, -38], round: 0.015 })
  const nock: V3 = [-pull, 0, 0]
  k.tube([arc(1), nock, arc(-1)], 0.02, 0.02, waterThread)
  if (!loaded) return
  k.limb(nock, [0.42, 0, 0], 0.018, 0.024, waterThread)
  k.limb([0.6, 0, 0], [0.34, 0, 0], 0.12, 0.02, droplet)
}

// The drop on its way, with what it leaves behind
const shot = (k: Rig, at: V3, rise: number) => k.at({ pos: at, rot: [0, -162, rise] }, () => {
  k.limb([0.1, 0, 0], [-0.2, 0, 0], 0.13, 0.02, droplet)
  for (const [x, y, size] of [[-0.34, 0.05, 0.045], [-0.46, -0.05, 0.035], [-0.6, 0.02, 0.025]] as const) k.ball([x, y, 0], size, waterThread)
})

const webbed = (k: Rig, at: V3, turn: number) => k.at({ pos: at, rot: [0, turn, 0] }, () => {
  k.ball([0, 0, 0], 0.095, frog)
  for (const x of [-0.1, 0, 0.1]) k.ball([x, 0.02, 0.1 - Math.abs(x) * 0.3], 0.058, toe)
})

// A small pouch that swells into a heart
function throat(k: Rig, swell: number, mood: string) {
  const full = swell > 0.3
  const skin = paint(full ? tint(mood, '#ffd9e4', 0.3) : '#c4eebc', full ? { glow: true } : { gloss: 0.4 })
  const shiny = paint(skin.color, skin.look, ([x, y, z]) => (full && z > 0 && Math.hypot(x - 0.3, y - 0.42) < 0.26 ? glare : null))
  k.at({ scale: 0.66 + swell * 0.62 }, () => k.soft(0.08, () => {
    k.both((side) => k.ball([0.05 + swell * 0.14, 0.02 + swell * 0.08, 0], [0.21, 0.19, 0.17], side === 1 ? skin : shiny))
    k.limb([0, -0.02, 0.01], [0, -0.04 - swell * 0.27, 0], 0.19, 0.17 - swell * 0.13, skin)
  }))
}

// Glass frog with a lily pad for wings and a bow of reed
const cupidkodok: Creature = {
  id: 'cupidkodok', size: 0.95, gait: 'hop', head: { at: [0, 1.38, 0.15], r: 0.84 },
  build(k, p) {
    const asleep = p.sleep > 0
    const drawn = p.special === 0.5
    const loosed = p.strike > 0 || p.special === 1
    const aim = Math.min(1, p.wind + p.strike + p.special * 2)
    const beat = Math.max(0, wave(p, 1) * wave(p, 1, 0.25) * 2) * (asleep ? 0.3 : 1) + p.joy * 0.7 + p.cast * 0.6 + p.special * 0.8
    const mood = p.sad ? '#a98ba0' : asleep ? '#e98cab' : '#ff5a8a'
    const swell = Math.min(1, Math.max(0, p.breath) * 0.08 + p.cast * 0.75 + p.joy * 0.8 + p.special * 0.9 + p.strike * 0.3)
    const leap = (0.05 + Math.max(0, -wave(p, 1)) * 0.14) * p.walk
    const recoil = p.special ? 0.16 : p.strike ? 0.3 : p.wind * 0.06
    k.at({ pos: [recoil, leap, -recoil * 0.68], rot: [0, aim * 16, 0] }, () => {
      k.both((side) => {
        const spread = 16 + wave(p, 8, 0.1) + p.cast * 12 + p.joy * 16 - p.sad * 22 + p.walk * wave(p, 16, 0.2) + (p.wind + p.strike) * 30 + (loosed ? 10 : drawn ? -14 : 0)
        const place = asleep
          ? { pos: [0.56, 0.86, -0.4] as V3, rot: [6, -76, -10] as V3 }
          : { pos: [0.13 + (loosed ? 0.08 : drawn ? -0.09 : 0), 1.12 + wave(p, 0.035, 0.2) - p.sad * 0.16, -0.58] as V3, rot: [-4, spread - p.hurt * 14, wave(p, 3, 0.15) - p.sad * 24] as V3 }
        k.at({ ...place, scale: 0.86 }, () => {
          k.plate(PAD_HALF, 0.04, padHalf, { round: 0.025 })
          k.ball(side === 1 ? [0.5, 0.42, 0.05] : [0.6, 0.1, 0.05], 0.075, dewdrop)
        })
      })
      k.soft(0.13, () => {
        k.ball([0, 0.6, 0], [0.46, 0.48, 0.42], frogBack)
        k.both(() => k.ball([0.44, 0.33, -0.02], [0.27, 0.31, 0.38], frog, [0, 24, -14]))
      })
      k.ball([0, 0.58, 0.13], [0.41, 0.43, 0.38], heartGlass(beat, mood, swell > 0.5 ? 0 : 1 - swell))
      k.both(() => {
        k.limb([0.5, 0.12, 0.06], [0.58, 0.08, 0.42], 0.11, 0.08, frog)
        for (const [x, z] of [[0.43, 0.54], [0.6, 0.6], [0.75, 0.48]] as const) {
          k.limb([0.58, 0.07, 0.4], [x, 0.06, z], 0.05, 0.045, frog)
          k.ball([x, 0.07, z], 0.075, toe)
        }
      })

      const raised = Math.min(1, p.joy + p.cast * 0.6)
      const bowHand = asleep ? [-0.3, 0.52, 0.5] as V3 : lerp(lerp([-0.84, 0.7 - (p.sad + p.eat) * 0.12, 0.6 - p.eat * 0.14], [-0.92, 1.0, 0.5], raised), [-0.94, 0.86, 0.74], aim)
      const freeHand: V3 = asleep ? [0.3, 0.48, 0.52] : drawn || p.wind ? [-0.04 - p.wind * 0.12, 0.88 - p.special * 0.3, 0.56] : loosed ? [0.66, 0.96, 0.3] : lerp([0.44, 0.66, 0.42], [0.84, 1.16, 0.34], raised)
      for (const [shoulder, elbow, wrist] of [[[-0.36, 0.88, 0.08], lerp([-0.64, 0.66, 0.22], [-0.7, 0.86, 0.44], aim), bowHand], [[0.36, 0.88, 0.08], lerp([0.6, 0.66, 0.2], [0.62, 0.8, 0.28], aim), freeHand]] as V3[][]) {
        k.limb(shoulder!, elbow!, 0.12, 0.1, frog)
        k.limb(elbow!, wrist!, 0.1, 0.08, frogLimb)
      }
      webbed(k, bowHand, -50)
      webbed(k, freeHand, aim ? -70 : -30)
      const tilt = asleep ? 66 : loosed && p.special ? -12 : aim ? p.special * 24 : p.sad * -6 - 10
      const held = asleep ? { pos: [0, 0.56, 0.6] as V3, rot: [0, 10, 0] as V3 } : { pos: bowHand, rot: [0, -150 - aim * 12, 0] as V3 }
      k.at(held, () => k.at({ rot: [0, 0, tilt] }, () => k.at({ pos: [-0.34, 0, 0] }, () => reedBow(k, drawn ? 0.5 : p.wind * 0.4, aim > 0 && !loosed))))
      if (loosed) shot(k, p.special ? [-0.72, 2.26, 0.7] : [-1.12, 0.88, 0.82], p.special ? 66 : 0)

      k.at({ pos: [0, 1.04, 0.02], rot: [-p.cast * 10 - p.joy * 4 - p.special * 8, aim * -26, wave(p, 1.5, 0.1)] }, () => {
        const sink = p.eat === 1 ? 0.13 : 0
        const tired = p.sad || p.rest
        k.soft(0.1, () => {
          k.ball([0, 0.24, 0.08], [0.64, 0.4, 0.5], frogBack)
          k.both(() => k.ball([0.36, 0.56 - sink, 0.14], [0.24, 0.25, 0.24], frog))
        })
        k.ball([0, 0.13, 0.13], [0.58 + sink * 0.5, 0.29, 0.47], chin)
        k.both(() => {
          k.eye([0.4, 0.6 - sink, 0.36], [0.45, 0.08, 1], [0.17, 0.19], { style: tired ? 'calm' : 'bold', iris: '#e0a020', look: [0, p.sad * -0.6] })
          k.ball([0.49, 0.2, 0.38], [0.09, 0.055, 0.05], pinkCheek, [0, 48, 0])
        })
        const curl = p.sad ? -34 : 44
        const smile = steps(8).map((t) => onEgg([0, 0.16, 0.12], [0.61, 0.36, 0.5], -48 + t * 96, 2 + Math.abs(t - 0.5) ** 2 * curl))
        if (p.eat && !sink) {
          k.ball([0, 0.13, 0.5], [0.2, 0.14, 0.12], gullet)
          k.ball([0, 0.06, 0.58], [0.12, 0.05, 0.08], pinkCheek)
        } else k.line(smile, '#24543f')
        k.line([[0.08, 0.34, 0.58], [0.09, 0.34, 0.58]], '#24543f')
        k.line([[-0.08, 0.34, 0.58], [-0.09, 0.34, 0.58]], '#24543f')
        k.at({ pos: [0, -0.08 - swell * 0.12, 0.44 + swell * 0.06], rot: [16, 0, 0] }, () => throat(k, swell, mood))
        k.wear([0, 0.24, 0.04], 0.56)
      })
    })
  },
}

const LETTERS: Record<string, string[]> = {
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  B: ['###.', '#..#', '###.', '#..#', '###.'],
  U: ['#..#', '#..#', '#..#', '#..#', '####'],
  O: ['####', '#..#', '#..#', '#..#', '####'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  7: ['###', '..#', '.#.', '.#.', '.#.'],
}
const LETTER_COLUMN = 4.9
type Lettering = [letter: string, column: number][]
// Which letter is painted at this heading and height, if any
const stencil = (text: Lettering, from: number, low: number, high: number, [x, y, z]: V3) => {
  const across = (((Math.atan2(x, z) * 360) / TAU - from + 360) % 360) / LETTER_COLUMN
  const row = Math.floor(((high - y) / (high - low)) * 5)
  return text.find(([letter, column]) => across >= column && LETTERS[letter]![row]?.[Math.floor(across - column)] === '#')?.[0]
}

const BUOY_NAME: Lettering = [['T', 0], ['B', 4.5], ['U', 9.5], ['O', 14.5], ['Y', 19.5]]

const buoyRed = paint('#d8432f', { gloss: 0.3 })
const buoyWhite = paint('#f7ecd6', { gloss: 0.15 })
const stencilInk = paint('#2c3a66')
const washedOut = paint('#e3d3bd')
const weed = paint('#3f8f80', { grain: 0.15 })
const rust = paint('#b0532f', { grain: 0.1 })
const hull = paint('#d8432f', { gloss: 0.3 }, (u) => {
  const heading = Math.atan2(u[0], u[2])
  if (u[1] < -0.62 + Math.sin(heading * 7) * 0.05) return weed
  if (u[1] < -0.2 || u[1] > 0.62) return null
  const front = stencil(BUOY_NAME, -22, -0.02, 0.5, u)
  if (front) return front === 'U' ? washedOut : stencilInk
  return stencil([['7', 0]], 200, -0.02, 0.5, u) ? buoyRed : buoyWhite
})
const dome = paint('#d8432f', { gloss: 0.3 }, ([x, y, z]) => (Math.hypot(x + 0.5, y - 0.72, z + 0.1) < 0.2 || Math.hypot(x - 0.62, y - 0.4, z + 0.5) < 0.16 ? rust : null))
const steel = paint('#51618c', { gloss: 0.3 })
const brass = paint('#eab13a', { gloss: 0.5 })
const rope = paint('#cfa56a', { grain: 0.1 }, ([x, y]) => (Math.sin(y * 14 + x * 3) > 0.55 ? ropeShade : null))
const ropeShade = paint('#9a7040')
const barnacle = paint('#efe0cc', { grain: 0.1 })
const lampLit = paint('#ffe06a', { glow: true })
const lampOut = paint('#7e93a6', { gloss: 0.6 })
const flare = paint('#fff2b0', { glow: true })
const brow = paint('#2c3a66')
const rouge = paint('#f28a6a')

function bell(k: Rig, swing: number, size = 1) {
  k.at({ rot: [0, 0, swing], scale: size }, () => {
    k.limb([0, 0, 0], [0, -0.08, 0], 0.025, 0.025, steel)
    k.limb([0, -0.14, 0], [0, -0.3, 0], 0.09, 0.15, brass)
    k.ring([0, -0.36, 0], 0.16, 0.035, brass)
    k.ball([0, -0.42, 0], 0.055, steel)
  })
}
function lamp(k: Rig, light: number) {
  k.limb([0, 0.02, 0], [0, 0.08, 0], 0.1, 0.13, steel)
  k.ball([0, 0.23, 0], [0.17, 0.16, 0.17], light > 0 ? lampLit : lampOut)
  k.limb([0, 0.36, 0], [0, 0.43, 0], 0.17, 0.06, brass)
  k.ball([0, 0.51, 0], 0.05, brass)
  if (light > 1.5) for (let i = 0; i < 8; i++) k.at({ pos: [0, 0.23, 0], rot: [0, 34, i * 45 + 22] }, () => k.cone([0, 0.24, 0], [0, 0.26 + 0.09 * light, 0], 0.04, flare))
}
// Twisted by hand, so it is a chain of short strands
const coil = (k: Rig, y: number, radius: number, thick: number) => {
  const turn = steps(20).map((t): V3 => [Math.sin(t * TAU) * radius, y, Math.cos(t * TAU) * radius])
  for (let i = 0; i < 20; i++) k.limb([turn[i]![0], y - thick * 0.4, turn[i]![2]], [turn[i + 1]![0], y + thick * 0.4, turn[i + 1]![2]], thick, thick, i % 2 ? rope : ropePlain)
}
const ropePlain = paint('#cfa56a', { grain: 0.1 })

const BARNACLES: V3[] = [[70, -34, 0.08], [82, -26, 0.06], [58, -40, 0.06], [-46, -32, 0.07], [190, -30, 0.08], [204, -38, 0.06]]

// Rolls a round-bottomed body over the ground
const rollOver = (k: Rig, lean: V3, [wide, tall]: V2, [shift, lift]: V2, build: () => void) => {
  const over = (Math.hypot(lean[0], lean[2]) * TAU) / 360
  k.at({ pos: [shift, lift + Math.hypot(Math.cos(over) * tall, Math.sin(over) * wide), 0], rot: lean }, () => k.at({ pos: [0, -tall, 0] }, build))
}

// Harbour buoy that lost a letter and took what was left for a name
const tboy: Creature = {
  id: 'tboy', size: 1, gait: 'drift', head: { at: [0, 1.32, 0.1], r: 1.26 },
  build(k, p) {
    const asleep = p.sleep > 0
    const fallen = p.special === 0.5
    const back = p.special === 1
    const roll = asleep ? -74 : fallen ? -100 : back ? 12 : wave(p, 3) + p.walk * wave(p, 13) + p.hurt * 20 + p.joy * wave(p, 9, 0.1)
    const swing = wave(p, 13, 0.22) + p.walk * wave(p, 40, 0.2) + p.joy * 34 - p.wind * 24 + p.strike * 40 + p.hurt * 30 + (back ? 44 : 0) - roll * (asleep || fallen ? 1 : 0.6)
    const light = asleep || p.sad || fallen ? 0 : 1 + p.cast * 1.2 + (back ? 1 : 0)
    const raise = wave(p, 5, 0.1) - p.joy * 12 - p.sad * 34 - p.rest * 10 + p.sleep * 18 + (fallen ? 48 : 0)
    const spin = p.strike * 64 - p.wind * 34
    rollOver(k, [p.wind * -6 + p.strike * 8 - p.eat * 16 - p.sad * 10, 0, roll], [0.86, 0.68], [asleep ? -0.5 : fallen ? -0.72 : 0, p.eat * 0.16 + p.sad * 0.03], () => {
      k.soft(0.08, () => {
        k.ball([0, 0.68, 0], [0.86, 0.68, 0.86], hull)
        k.ball([0, 1.24, 0], [0.64, 0.6, 0.64], dome)
      })
      coil(k, 1.05, 0.7, 0.06)
      k.tube([[0.46, 1.04, -0.6], [0.52, 0.8, -0.72], [0.5 + wave(p, 0.04, 0.2), 0.52, -0.78]], 0.05, 0.05, rope)
      k.ball([0.46, 1.04, -0.6], 0.1, ropePlain)
      k.ball([0.5 + wave(p, 0.04, 0.2), 0.47, -0.78], 0.075, ropePlain)
      for (const [heading, height, size] of BARNACLES) k.ball(onEgg([0, 0.68, 0], [0.86, 0.68, 0.86], heading, height), size, barnacle)
      k.limb([0, 1.76, -0.1], [0, 2.03, -0.1], 0.065, 0.055, steel)
      k.ball([0, 2.03, -0.1], 0.09, brass)
      k.at({ pos: [0, 2.03, -0.1], rot: [0, spin, raise - (back ? 52 : 0)] }, () => {
        k.limb([0, 0, 0], [0.6, 0, 0], 0.055, 0.055, buoyWhite)
        k.at({ pos: [0.6, 0.02, 0], rot: [0, 0, -raise * 0.6] }, () => lamp(k, light))
      })
      k.at({ pos: [0, 2.03, -0.1], rot: [0, spin, -raise - p.joy * 40] }, () => {
        k.limb([0, 0, 0], [-0.6, 0, 0], 0.055, 0.055, buoyWhite)
        k.at({ pos: [-0.56, 0, 0], rot: [0, 0, raise + p.joy * 40] }, () => bell(k, swing))
      })
      k.both(() => {
        k.eye([0.25, 1.42, 0.56], [0.36, 0.1, 1], [0.15, 0.18], { style: p.sad || p.rest ? 'calm' : 'bold', iris: '#3f79c4', look: [0, p.sad * -0.6] })
        k.limb([0.13, 1.7 + p.sad * 0.03 - p.strike * 0.08, 0.5], [0.35, 1.66 - p.sad * 0.08 + p.strike * 0.03, 0.42], 0.055, 0.045, brow)
        k.ball([0.43, 1.25, 0.46], [0.09, 0.055, 0.04], rouge, [0, 40, 0])
      })
      const shout = p.joy || back ? 0.13 : p.cast || fallen || p.strike || p.eat ? 0.08 : 0
      if (shout) k.ball([0, 1.2, 0.61], [shout, 0.075, 0.05], gullet)
      else k.line(steps(4).map((t): V3 => [t * 0.24 - 0.12, 1.2 + (t - 0.5) ** 2 * (p.sad ? -0.24 : 0.2), 0.63]), '#3a1f38')
      k.wear([0, 1.24, 0], [0.64, 0.6, 0.64])
    })
  },
}

const boldHull = paint('#d8432f', { gloss: 0.35 }, (u) => {
  if (u[1] < -0.16 || u[1] > 0.6) return u[1] < -0.62 ? steel : null
  const letter = stencil(BUOY_NAME, -22, -0.02, 0.48, u)
  if (letter && letter !== 'U') return stencilInk
  return stencil([['7', 0]], 200, -0.02, 0.48, u) ? buoyRed : buoyWhite
})
const tower = paint('#3b4a7a', { gloss: 0.25 })
const stripedArm = paint('#f7ecd6', { gloss: 0.15 }, ([, y]) => (y > 0.36 && y < 0.7 ? buoyRed : null))
const lens = (light: number) => {
  const glass = light > 0.5 ? lampLit : paint('#c79a4a', { gloss: 0.6 })
  const groove = light > 0.5 ? paint('#ffb52e', { glow: true }) : paint('#8f6a3c', { gloss: 0.4 })
  return paint(glass.color, glass.look, ([, y]) => (Math.abs(Math.sin(y * 5.4)) < 0.34 ? groove : null))
}
const chime = (k: Rig, reach: number) => {
  for (const [radius, sweep] of [[0.3, 40], [0.42, 34]] as const) k.tube(steps(5).map((t): V3 => {
    const angle = ((t - 0.5) * sweep * 2 * TAU) / 360
    return [Math.cos(angle) * radius * reach, Math.sin(angle) * radius * reach, 0]
  }), 0.022, 0.022, flare)
}
// His missing letter, in brass and bolted on
function brassU(k: Rig, center: V3, radius: V3) {
  const spot = (heading: number, height: number) => onEgg(center, radius, heading, height)
  k.tube([spot(25, 28), spot(25, 3), spot(42, 3), spot(42, 28)], 0.052, 0.052, brass)
}

// Navigation buoy: a cage, a proper light, three bells and a moustache of rope
const buoyant: Creature = {
  id: 'buoyant', size: 1, gait: 'drift', head: { at: [0, 1.78, 0.1], r: 0.96 },
  build(k, p) {
    const asleep = p.sleep > 0
    const building = p.special === 0.5
    const ringing = p.special === 1
    const roll = wave(p, 2) + p.walk * wave(p, 7) + p.hurt * 13 + p.sleep * 9 + p.joy * wave(p, 5, 0.1)
    const clang = ringing ? 40 : p.joy * 26 + p.cast * 24
    const swing = (delay: number) => wave(p, 9, delay) + p.walk * wave(p, 26, delay) + p.strike * 22 - p.wind * 16 + p.hurt * 24 - roll * 0.6
    const light = asleep ? 0.2 : p.sad ? 0.3 : building ? 1.4 : ringing ? 3 : 1 + p.cast * 1.4
    const raise = wave(p, 3, 0.1) + p.joy * 24 + (ringing ? 22 : 0) + p.cast * 12 - p.sad * 40 - p.sleep * 46 - p.rest * 16 - (building ? 24 : 0)
    const lit = light > 1.2
    rollOver(k, [p.wind * -4 - p.strike * 6 - p.eat * 8 - p.sad * 4, 0, roll], [1, 0.54], [0, 0], () => {
      k.ball([0, 0.54, 0], [1, 0.54, 1], boldHull)
      k.ring([0, 0.42, 0], 0.96, 0.07, steel)
      brassU(k, [0, 0.54, 0], [1.01, 0.56, 1.01])
      for (let i = 0; i < 18; i++) k.ball(onEgg([0, 0.86, 0], [0.8, 0, 0.8], i * 20, 0), i % 2 ? [0.075, 0.05, 0.075] : [0.055, 0.08, 0.055], i % 2 ? steel : tower)
      k.soft(0.1, () => {
        k.limb([0, 0.9, 0], [0, 1.14, 0], 0.66, 0.58, buoyRed)
        k.ball([0, 1.33, 0], [0.57, 0.45, 0.57], buoyRed)
      })
      for (let i = 0; i < 4; i++) k.at({ rot: [0, 79 + i * 90, 0] }, () => {
        k.limb([0, 1.62, 0.4], [0, 2.4, 0.27], 0.04, 0.036, tower)
        k.at({ rot: [0, 45, 0] }, () => k.limb([-0.26, 1.99, 0.26], [0.26, 1.99, 0.26], 0.034, 0.034, tower))
      })
      k.at({ pos: [0, 2.4, 0] }, () => bell(k, swing(0.3) + clang * 0.4, 0.95))
      k.ball([0, 2.42, 0], [0.38, 0.06, 0.38], brass)
      k.ball([0, 2.66, 0], [0.26, 0.25, 0.26], lens(light))
      k.ball([0, 2.88, 0], [0.27, 0.08, 0.27], brass)
      k.cone([0, 2.9, 0], [0, 3.06, 0], 0.13, buoyRed)
      if (lit) k.at({ pos: [0, 2.66, 0], rot: [0, 34, 0] }, () => k.both(() => {
        const far = 0.5 + 0.18 * light
        k.plate([[0.34, -0.06], [0.34, 0.06], [far, 0.15], [far, -0.15]], 0.03, flare, { round: 0.01 })
        for (const turn of [36, -36]) k.at({ rot: [0, 0, turn] }, () => k.cone([0.36, 0, 0], [0.4 + 0.07 * light, 0, 0], 0.045, flare))
      }))
      k.both((side) => k.at({ pos: [0.32, 1.99, 0], rot: [0, side * (p.strike * -50 + p.wind * 24), raise] }, () => {
        k.limb([0, 0, 0], [0.7, 0, 0], 0.065, 0.055, stripedArm)
        k.at({ pos: [0.68, 0, 0], rot: [0, 0, -raise] }, () => {
          bell(k, side * swing(0.2) + clang, 1.15)
          if (ringing) k.at({ pos: [0.1, -0.3, 0] }, () => chime(k, 1))
        })
      }))
      k.both(() => {
        k.eye([0.21, 1.38, 0.49], [0.36, 0.08, 1], [0.13, 0.15], { style: p.sad || p.rest ? 'calm' : p.strike || p.wind ? 'angry' : 'bold', iris: '#3f79c4', look: [0, p.sad * -0.6] })
        k.limb([0.09, 1.62 + p.sad * 0.04 - p.strike * 0.05, 0.46], [0.33, 1.59 - p.sad * 0.06 + p.strike * 0.04, 0.36], 0.06, 0.045, brow)
        k.tube([[0.02, 1.19, 0.61], [0.16, 1.13, 0.62], [0.32, 1.16 + p.joy * 0.05 - p.sad * 0.08, 0.54], [0.41, 1.26 + p.joy * 0.05 - p.sad * 0.16, 0.44]], 0.08, 0.03, rope)
      })
      if (p.joy || p.cast || p.eat || ringing) k.ball([0, 1.05, 0.62], [0.11, 0.07, 0.05], gullet)
      k.wear([0, 1.3, 0], [0.57, 0.48, 0.57])
    })
  },
}

export const NEW_A: Creature[] = [cupidkodok, tboy, buoyant]
