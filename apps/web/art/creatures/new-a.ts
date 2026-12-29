import type { V2, V3 } from '../kit/math.ts'
import { paint, smooth, tint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
const lerp = (a: V3, b: V3, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as V3
const inHeart = (x: number, y: number) => (x * x + y * y - 1) ** 3 - x * x * y ** 3 < 0
// Same scatter every time, so nothing jumps between frames
const scatter = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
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
const CRESCENT: V2[] = [
  ...steps(8).map((t): V2 => [Math.cos((t * 1.4 - 0.7) * Math.PI) * 0.15, Math.sin((t * 1.4 - 0.7) * Math.PI) * 0.15]),
  ...steps(6).map((t): V2 => [Math.cos((0.62 - t * 1.24) * Math.PI) * 0.12 - 0.05, Math.sin((0.62 - t * 1.24) * Math.PI) * 0.12]),
]
const moonlit = paint('#ffe9a0', { glow: true })
const satchel = paint('#a85a3e', { grain: 0.08 })
const satchelStrap = paint('#7a3f33')
const letter = paint('#fff6e2')
const waxSeal = paint('#ef4a6f', { gloss: 0.4 })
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
  if (k.skin) k.plate(CRESCENT, 0.05, moonlit, { pos: [0.08, 0.82, 0], rot: [0, 0, 200], round: 0.02 })
  else {
    k.limb(arc(1), [0.12, 0.86, 0], 0.068, 0.06, cattail)
    k.cone([0.12, 0.88, 0], [0.22, 1.02, 0], 0.03, reed)
  }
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
function throat(k: Rig, swell: number, mood: string, pale: string) {
  const full = swell > 0.3
  const skin = paint(full ? tint(mood, pale, 0.3) : '#c4eebc', full ? { glow: true } : { gloss: 0.4 })
  const shiny = paint(skin.color, skin.look, ([x, y, z]) => (full && z > 0 && Math.hypot(x - 0.3, y - 0.42) < 0.26 ? glare : null))
  k.at({ scale: 0.66 + swell * 0.62 }, () => k.soft(0.08, () => {
    k.both((side) => k.ball([0.05 + swell * 0.14, 0.02 + swell * 0.08, 0], [0.21, 0.19, 0.17], side === 1 ? skin : shiny))
    k.limb([0, -0.02, 0.01], [0, -0.04 - swell * 0.27, 0], 0.19, 0.17 - swell * 0.13, skin)
  }))
}

const WING_STARS: V3[] = [[0.28, 0.58, 0.045], [0.66, 0.24, 0.035], [0.4, -0.3, 0.05], [0.18, -0.6, 0.035]]

function mailbag(k: Rig) {
  k.tube([[-0.34, 0.98, 0.1], [-0.12, 0.86, 0.46], [0.2, 0.56, 0.52], [0.5, 0.42, 0.42]], 0.04, 0.04, satchelStrap)
  k.tube([[-0.36, 0.98, 0.06], [-0.24, 0.9, -0.36], [0.12, 0.68, -0.48], [0.46, 0.52, -0.42], [0.7, 0.42, -0.06]], 0.04, 0.04, satchelStrap)
  k.at({ pos: [0.68, 0.36, 0.3], rot: [0, 50, -6] }, () => {
    k.box([0.06, 0.24, -0.02], [0.17, 0.13, 0.02], 0.015, letter, [0, 0, 14])
    k.box([-0.08, 0.22, 0.01], [0.15, 0.12, 0.02], 0.015, letter, [0, 0, -10])
    k.box([0, 0, 0], [0.26, 0.2, 0.1], 0.06, satchel)
    k.box([0, 0.08, 0.07], [0.27, 0.12, 0.06], 0.05, satchelStrap)
    k.ball([0, -0.02, 0.13], 0.055, waxSeal)
  })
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
    const mood = (k.skin ? ['#8d8fb0', '#e0b85c', '#ffc93f'] : ['#a98ba0', '#e98cab', '#ff5a8a'])[p.sad ? 0 : asleep ? 1 : 2]!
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
          if (k.skin) for (const [x, y, size] of WING_STARS) k.both((face) => k.ball([x * face, y, 0], [size, size, 0.06], moonlit))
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

      if (k.skin) mailbag(k)

      const raised = Math.min(1, p.joy + p.cast * 0.6)
      const bowHand = asleep ? [-0.2, 0.52, 0.5] as V3 : lerp(lerp([-0.84, 0.7 - (p.sad + p.eat) * 0.12, 0.6 - p.eat * 0.14], [-0.92, 1.0, 0.5], raised), [-0.94, 0.86, 0.74], aim)
      const freeHand: V3 = asleep ? [0.3, 0.48, 0.52] : drawn || p.wind ? [-0.04 - p.wind * 0.12, 0.88 - p.special * 0.3, 0.56] : loosed ? [0.66, 0.96, 0.3] : lerp([0.44, 0.66, 0.42], [0.84, 1.16, 0.34], raised)
      for (const [shoulder, elbow, wrist] of [[[-0.36, 0.88, 0.08], lerp([-0.64, 0.66, 0.22], [-0.7, 0.86, 0.44], aim), bowHand], [[0.36, 0.88, 0.08], lerp([0.6, 0.66, 0.2], [0.62, 0.8, 0.28], aim), freeHand]] as V3[][]) {
        k.limb(shoulder!, elbow!, 0.12, 0.1, frog)
        k.limb(elbow!, wrist!, 0.1, 0.08, frogLimb)
      }
      webbed(k, bowHand, -50)
      webbed(k, freeHand, aim ? -70 : -30)
      const tilt = asleep ? 66 : loosed && p.special ? -12 : aim ? p.special * 24 : p.sad * -6 - 10
      const held = asleep ? { pos: [0.1, 0.56, 0.6] as V3, rot: [0, 10, 0] as V3 } : { pos: bowHand, rot: [0, -150 - aim * 12, 0] as V3 }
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
        k.at({ pos: [0, -0.08 - swell * 0.12, 0.44 + swell * 0.06], rot: [16, 0, 0] }, () => throat(k, swell, mood, k.skin ? '#fffbe0' : '#ffd9e4'))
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

const brushWood = paint('#b5643c', { gloss: 0.3 })
const ferrule = paint('#cfd9e0', { gloss: 0.5 })
const bristleTip = paint('#17a398', { gloss: 0.4 })
const bristle = paint('#fff3dc', {}, ([, y]) => (y > -0.1 ? bristleTip : null))
// Still wet, and somebody left the brush
const wetPaint = (k: Rig, center: V3, radius: V3, from: number) => {
  for (const [heading, long, thick] of [[-30, 14, 0.05], [2, 24, 0.06], [20, 10, 0.045], [47, 27, 0.06], [66, 13, 0.05], [150, 20, 0.06], [184, 12, 0.05], [222, 26, 0.06], [250, 14, 0.05]] as V3[]) {
    const drip = (down: number) => onEgg(center, radius, heading, from - down)
    k.tube([drip(-3), drip(long * 0.5), drip(long)], thick, thick * 1.1, buoyWhite)
  }
}
const brush = (k: Rig, at: V3, rot: V3) => k.at({ pos: at, rot }, () => {
  k.limb([0, -0.3, 0], [0, 0.12, 0], 0.045, 0.055, brushWood)
  k.box([0, 0.2, 0], [0.12, 0.07, 0.05], 0.02, ferrule)
  k.box([0, 0.36, 0], [0.12, 0.12, 0.045], 0.03, bristle)
})
const FLAGS = ['#e2574c', '#17a398', '#fff6e2'].map((color) => paint(color))
const bunting = (k: Rig, from: V3, to: V3, sag: number, flutter: number) => {
  const line = curve(from, lerp(from, to, 0.3), lerp(from, to, 0.7), to, 8).map(([x, y, z], i): V3 => [x, y - Math.sin((i / 8) * Math.PI) * sag, z])
  k.tube(line, 0.018, 0.018, letter)
  for (const i of [2, 4, 6]) k.plate([[-0.09, 0], [0.09, 0], [0, -0.2]], 0.03, FLAGS[i / 2 - 1]!, { pos: line[i]!, rot: [flutter, 0, 0], round: 0.01 })
}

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
    rollOver(k, [p.wind * -6 + p.strike * 8 + p.hurt * 6 - p.eat * 16 - p.sad * 10, 0, roll], [0.86, 0.68], [asleep ? -0.42 : fallen ? -0.72 : 0, p.eat * 0.16 + p.sad * 0.03 + p.sleep * 0.08 + (fallen ? 0.05 : 0)], () => {
      k.soft(0.08, () => {
        k.ball([0, 0.68, 0], [0.86, 0.68, 0.86], hull)
        k.ball([0, 1.24, 0], [0.64, 0.6, 0.64], dome)
      })
      coil(k, 1.05, 0.7, 0.06)
      k.tube([[0.46, 1.04, -0.6], [0.52, 0.8, -0.72], [0.5 + wave(p, 0.04, 0.2), 0.52, -0.78]], 0.05, 0.05, rope)
      k.ball([0.46, 1.04, -0.6], 0.1, ropePlain)
      k.ball([0.5 + wave(p, 0.04, 0.2), 0.47, -0.78], 0.075, ropePlain)
      if (k.skin) {
        wetPaint(k, [0, 0.68, 0], [0.86, 0.68, 0.86], -10)
        brush(k, [0.6, 1.16, 0.38], [8, 34, -24])
      }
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
function boltedU(k: Rig, center: V3, radius: V3, metal: Material) {
  const spot = (heading: number, height: number) => onEgg(center, radius, heading, height)
  k.tube([spot(25, 28), spot(25, 3), spot(42, 3), spot(42, 28)], 0.052, 0.052, metal)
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
    rollOver(k, [p.wind * -4 - p.strike * 6 + p.hurt * 8 - p.eat * 8 - p.sad * 4, 0, roll], [1, 0.54], [0, 0], () => {
      k.ball([0, 0.54, 0], [1, 0.54, 1], boldHull)
      k.ring([0, 0.42, 0], 0.96, 0.07, steel)
      boltedU(k, [0, 0.54, 0], [1.01, 0.56, 1.01], k.skin ? FLAGS[0]! : brass)
      if (k.skin) {
        wetPaint(k, [0, 0.54, 0], [1, 0.54, 1], -14)
        brush(k, [0.72, 1.06, 0.4], [8, 34, -28])
      }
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
      const spin = p.wind * 24 - p.strike * 50
      if (k.skin) k.both((side) => {
        const [lift, turn] = [(raise * TAU) / 360, (side * spin * TAU) / 360]
        const hand: V3 = [0.32 + Math.cos(turn) * Math.cos(lift) * 0.7, 2.02 + Math.sin(lift) * 0.7, -Math.sin(turn) * Math.cos(lift) * 0.7]
        bunting(k, [0.3, 2.86, 0], hand, 0.1, wave(p, 12, 0.2))
      })
      k.both((side) => k.at({ pos: [0.32, 1.99, 0], rot: [0, side * spin, raise] }, () => {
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
      k.wear([0, 1.2, -0.02], [0.74, 0.62, 0.74])
    })
  },
}

const inPleats = (from: number): Material['mark'] => ([x, y, z]) => (y > from ? pleat(Math.atan2(x, z), y, 9) : null)
const DOUGH = '#f2d9d4'
const doughLook = { shade: '#4a3590', gloss: 0.12 }
const dough = paint(DOUGH, doughLook)
const crease = paint('#b286c2', doughLook)
const fold = paint('#dfbad2', doughLook)
const steamed = paint('#bf9fdc', doughLook)
// Each pleat has a lit side, a soft side and a crease
const pleat = (heading: number, y: number, count: number) => {
  const turn = ((((heading * count) / TAU + y * 0.5) % 1) + 1) % 1
  return turn < 0.14 ? crease : turn < 0.42 ? fold : null
}
const doughTop = paint(DOUGH, doughLook, ([x, y, z]) => (y > 0.3 - (z > 0 ? 0 : 0.5) ? pleat(Math.atan2(x, z), y, 9) : null))
const doughNeck = paint(DOUGH, doughLook, inPleats(-9))
const cord = paint('#5b48c2', { gloss: 0.3 })
const bead = paint('#5fe3d2', { glow: true })
const maw = paint('#3a1c4a')
const tongue = paint('#ef6f9c', { gloss: 0.4 })
// The last sound of the sea, still going round in there
const echo = (skin: string, look: typeof doughLook, [wide, tall]: V2, t: number, strength: number, base: Material) => {
  const [core, ring, faint] = [paint('#eafffb', { glow: true }), paint('#4fe0d0', { glow: true }), paint(tint(skin, '#4fe0d0', 0.5), look)]
  return paint(skin, look, ([x, y, z]) => {
    const far = Math.hypot(x * wide, (y + 0.2) * tall)
    if (z > 0 && far < 0.075) return core
    if (z > 0 && far < strength) {
      const turn = (((far * 8 - t * 2) % 1) + 1) % 1
      if (turn < 0.42) return far < strength * 0.72 ? ring : faint
    }
    return y < -0.5 + Math.sin(Math.atan2(x, z) * 5) * 0.04 ? base : null
  })
}
// Drawn as a chain, so it takes no more room than it needs
const hoop = (k: Rig, high: number, radius: number, thick: number, material: Material) =>
  k.tube(steps(22).map((t): V3 => [Math.sin(t * TAU) * radius, high, Math.cos(t * TAU) * radius]), thick, thick, material)
const curve = (a: V3, b: V3, c: V3, d: V3, count = 7) => steps(count).map((t) => lerp(lerp(lerp(a, b, t), lerp(b, c, t), t), lerp(lerp(b, c, t), lerp(c, d, t), t), t))
// Gathered cloth around an opening: blunt like a ruffle or pointed like a crown
function frill(k: Rig, count: number, radius: number, flare: number, tall: number, point: number, colours: readonly Material[]) {
  const wide = (radius * Math.PI) / count + 0.045
  const top = wide + (Math.sin((flare * TAU) / 360) * tall * Math.PI) / count
  for (let i = 0; i < count; i++) k.at({ rot: [0, (i * 360) / count, 0] }, () => {
    k.plate([[-wide, -0.05], [wide, -0.05], [top, tall * 0.8], [top * (1 - point), tall], [-top * (1 - point), tall], [-top, tall * 0.8]], 0.05, colours[i % colours.length]!, { pos: [0, 0, radius], rot: [flare, 0, 0], round: 0.025 })
  })
}

const lacquer = paint('#d8433f', { gloss: 0.5 }, ([, y]) => (y > 0.84 ? chopstickEnd : null))
const chopstickEnd = paint('#ffd27a', { gloss: 0.4 })
const sesame = paint('#fff0cf')
const chopsticks = (k: Rig, place: { pos: V3; rot: V3 }, long: number, spread: number) => k.at(place, () => {
  for (const turn of [-spread, spread]) k.at({ rot: [0, 0, turn] }, () => k.limb([-long, 0, turn * 0.004], [long, 0, turn * 0.004], 0.026, 0.045, lacquer))
})
const seeds = (k: Rig, center: V3, radius: V3) => {
  for (let i = 0; i < 16; i++) k.ball(onEgg(center, radius, i * 137.5, 34 + scatter(i, 3) * 26), [0.04, 0.022, 0.03], sesame, [0, i * 137.5, i * 40])
}

// Dumpling pouch: the drawstring on its head is its mouth
const nyaminyut: Creature = {
  id: 'nyaminyut', size: 0.84, gait: 'hop', head: { at: [0, 1.06, 0.05], r: 1 },
  build(k, p) {
    const holding = p.special === 0.5
    const open = Math.min(1, p.strike * 0.9 + (p.eat && p.eat < 1 ? 0.8 : 0) + p.joy * 0.3 + p.cast * 0.25 + (p.special === 1 ? 1 : 0))
    const plump = p.wind * 0.08 + (holding ? 0.1 : 0) + (p.eat === 1 ? 0.07 : 0) - p.sleep * 0.05 + p.breath * 0.015
    const bend = p.strike * 58 - p.wind * 16 + p.sad * 46 + wave(p, 3, 0.12) + (p.special === 1 ? 34 : 0) - p.hurt * 22
    const flop = p.sleep * 52 + wave(p, 4, 0.2) + p.walk * wave(p, 16, 0.2)
    const strength = 0.3 + Math.max(0, wave(p, 1)) * 0.05 + p.cast * 0.16 + p.special * 0.16 + p.joy * 0.06 - p.sad * 0.17 - p.sleep * 0.1
    const leap = Math.max(0, -wave(p, 1)) * p.walk * 0.14
    k.at({ pos: [0, leap + p.eat * 0.03, 0], scale: [1 + plump + p.sleep * 0.1, 1 + plump * 0.6 - p.sleep * 0.08, 1 + plump + p.sleep * 0.1] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0.56, 0], [0.8, 0.54, 0.74], echo(DOUGH, doughLook, [0.8, 0.54], p.t, strength, steamed))
        k.ball([0, 0.94, 0], [0.56, 0.5, 0.53], doughTop)
        k.both(() => {
          k.ball([0.34, 0.11, 0.42], [0.18, 0.12, 0.22], dough)
          k.ball([0.74 + p.joy * 0.04, 0.62 + p.joy * 0.2 + p.cast * 0.1 - p.sad * 0.06, 0.24], [0.17, 0.12, 0.13], dough, [0, 0, 28 + p.joy * 30])
        })
      })
      k.both(() => {
        k.eye([0.27, 0.9, 0.55], [0.4, 0.12, 1], [0.13, 0.16], { style: p.sad || p.rest ? 'calm' : p.strike || p.wind ? 'sly' : 'bold', iris: '#7a55d6', look: [0, p.sad * -0.5] })
        k.ball([0.45, 0.73, 0.55], [0.1, 0.055, 0.04], pinkCheek, [0, 40, 0])
      })
      k.at({ pos: [0, 1.3 + p.strike * 0.1, 0], rot: [bend, 0, flop] }, () => {
        const mouth = 0.13 + open * 0.34
        k.soft(0.1, () => {
          k.limb([0, -0.12, 0], [0, 0.08 - open * 0.24, 0], 0.34 + open * 0.08, 0.18 + open * 0.22, doughNeck)
        })
        k.at({ pos: [0, 0.22 + open * 0.1, 0] }, () => {
          if (open) {
            k.ball([0, 0.06, 0], [mouth + 0.03, 0.07, mouth + 0.03], maw)
            k.tube(curve([0, 0, -0.04], [0, 0.3 * open, 0], [0, 0.42 * open, 0.3 * open], [0, 0.16, mouth + 0.12 * open]), 0.13 * open, 0.11 * open, tongue)
          }
          k.ring([0, 0, 0], mouth + 0.06, 0.055, cord)
          k.ball([0, 0, -mouth - 0.12], 0.08, cord)
          k.both(() => k.ring([0.15, 0.02, -mouth - 0.15], 0.1, 0.035, cord, [70, 0, 24]))
          frill(k, 8, mouth, 24 + open * 22, 0.3, 0.5, [dough, crease])
        })
        k.both((side) => {
          const lift = p.joy * 0.4 + p.cast * 0.3 + (holding ? 0.5 : 0) + p.strike * 0.2 - p.sad * 0.12
          const sway = wave(p, 0.06, 0.25 + side * 0.04) + p.walk * wave(p, 0.12, 0.3)
          k.tube(curve([mouth + 0.05, 0.22, 0.06], [0.5 + open * 0.2, 0.36 + lift, 0.14], [0.6 + open * 0.2, 0.1 + lift * 1.3, 0.2], [0.62 + open * 0.2, -0.3 + lift * 1.4 + sway, 0.2]), 0.04, 0.036, cord)
          k.ball([0.62 + open * 0.2, -0.36 + lift * 1.4 + sway, 0.2], 0.1, bead)
        })
        if (k.skin) chopsticks(k, { pos: [0.04, 0.24 + open * 0.02, -mouth - 0.12], rot: [0, 0, 32] }, 0.62, 7)
        if (p.special === 1) for (const [high, wide] of [[0.66, 0.36], [0.92, 0.5]] as const) hoop(k, high, wide, 0.03, bead)
        k.wear([0, 0.24 + open * 0.16, -open * 0.52], 0.36, [-open * 72, 0, 0])
      })
      if (k.skin) seeds(k, [0, 0.94, 0], [0.57, 0.51, 0.54])
      if (p.cast === 1) hoop(k, 0.5, 0.98, 0.028, bead)
    })
  },
}

const VELVET = '#3b3486'
const velvetLook = { shade: '#0f0828', light: '#c9b4ff', gloss: 0.12 }
const velvetFold = paint('#2a2466', velvetLook)
const hem = paint('#b99cf5', { gloss: 0.2, shade: '#3a2380' })
const moonGold = paint('#f5bd4a', { gloss: 0.5 })
const mote = paint('#fff0b8', { glow: true })
const starlight = paint('#fff8dc', { glow: true })
const farStar = paint('#8f7ff0', { glow: true })
const nightGlove = paint('#e9deff', { shade: '#7a66c0' })
// The cloth turns into the night it was cut from
const starAt = (x: number, y: number, t: number, grid: number, many: number) => {
  const [column, row] = [Math.floor(x / grid), Math.floor(y / grid)]
  const chance = scatter(column, row)
  if (chance > many) return null
  const [dx, dy] = [x / grid - column - 0.5, y / grid - row - 0.5]
  return Math.hypot(dx, dy) < 0.2 + 0.12 * Math.abs(Math.sin((t + chance * 9) * Math.PI)) ? (chance < many * 0.5 ? starlight : farStar) : null
}
const cloakFold = (t: number, turn: number, from: number, to: number) => paint(turn % 2 ? '#2a2466' : VELVET, velvetLook, ([x, y, z]) => {
  const down = from + (to - from) * y
  return starAt(Math.atan2(x, z) + turn * 3, down * 3.4, t, 0.34, Math.max(0, down - 0.34) * 0.5) ?? (down > 0.6 + Math.sin(turn * 2.4) * 0.07 ? midnight : null)
})
const midnight = paint('#1a1444', velvetLook)

interface Sky { deeps: Material[]; trail: Material; lamps: Material[] }
const skyOf = (colours: string[], light: string, shade: string, trail: string, lamps: string[]): Sky => ({
  deeps: colours.map((color) => paint(color, { glow: true, light, shade })), trail: paint(trail, { glow: true, light: trail, shade }), lamps: lamps.map((color) => paint(color, { glow: true })),
})
const NIGHT = skyOf(['#0d0726', '#1a1040', '#33207a'], '#5a3fc0', '#050212', '#4a37a8', ['#ffb52e', '#a8542a', '#fff3c0'])
const BROTH = skyOf(['#a8541c', '#c4681f', '#e08a30'], '#ffd98a', '#4a1c10', '#f7c86a', ['#ffb02e', '#fff6e2', '#ffe08a'])
// Lamps it swallowed. The two nearest look back
const TRAILS = [[0.3, 4, 0.34], [0.48, 6, 0.46], [0.9, 9, 0.4]] as const
const ORBIT = { reach: 0.72, lamps: 5 }
const PAIR = [[-0.3, 0.0, 0.24], [0.3, 0.05, 0.2]] as const
interface Gaze { t: number; bright: number; look: V2; mood: 'open' | 'glad' | 'shut' }
function lanternAt([x, y]: V2, size: number, { mood }: Gaze, { lamps: [gold, shade, core] }: Sky): Material | null {
  const [u, v] = [x / size, y / size]
  if (mood === 'glad') return Math.abs(v - 0.3 + u * u * 1.1) < 0.24 && Math.abs(u) < 0.85 ? gold! : null
  if (mood === 'shut') return Math.abs(v + 0.1) < 0.16 && Math.abs(u) < 0.7 ? shade! : null
  if (v > 0.62 && v < 0.92 && Math.abs(u) < 0.62 - (v - 0.62) * 1.1) return shade!
  if (v < -0.62 && v > -0.86 && Math.abs(u) < 0.46) return shade!
  if (Math.abs(v) >= 0.62 || Math.abs(u) > 0.66 - v * v * 0.5) return null
  return Math.hypot(u, v) < 0.36 ? core! : gold!
}
const wellOf = (sky: Sky, gaze: Gaze) => {
  const { deeps, trail, lamps } = sky
  const { t, bright, look } = gaze
  return paint(deeps[0]!.color, deeps[0]!.look, ([x, y, z]) => {
    if (z < 0) return deeps[1]!
    for (const [cx, cy, size] of PAIR) {
      const found = lanternAt([x - look[0] - cx, y - look[1] - cy], size * bright, gaze, sky)
      if (found) return found
    }
    const [far, turn] = [Math.hypot(x, y), Math.atan2(x, y) / TAU + 1]
    const slot = ((turn - t / ORBIT.lamps) * ORBIT.lamps) % 1
    const near = Math.hypot((slot - 0.5) * (TAU / ORBIT.lamps) * ORBIT.reach, far - ORBIT.reach)
    if (near < 0.045) return lamps[2]!
    if (near < 0.085) return lamps[0]!
    if (Math.abs(far - ORBIT.reach) < 0.022 && slot > 0.5 && slot < 0.95) return trail
    if (TRAILS.some(([reach, arcs, share]) => Math.abs(far - reach) < 0.022 && ((turn - t / arcs) * arcs + reach * 7) % 1 < share)) return trail
    return far > 0.95 ? deeps[2]! : far > 0.8 ? deeps[1]! : null
  })
}

const fishcake = paint('#fff6ea', { gloss: 0.2 }, ([x, , z]) => {
  const far = Math.hypot(x, z)
  return Math.abs(((far * 1.7 - Math.atan2(x, z) / TAU + 2) % 1) - 0.5) < 0.17 && far < 0.8 ? fishcakeSwirl : null
})
const fishcakeSwirl = paint('#ff7f9c')
const nori = paint('#1f4a3c', { grain: 0.12 })
const noodle = paint('#ffe9b8', { gloss: 0.3 })
// What the cloak had in mind around midnight
const supper = (k: Rig, wide: number, t: number) => {
  k.ball([-wide * 0.56, -wide * 0.62, 0.12], [0.17, 0.05, 0.17], fishcake, [80, 0, 0])
  k.plate([[-0.16, 0], [0.16, 0], [0.18, 0.5], [-0.14, 0.48]], 0.04, nori, { pos: [wide * 0.78, wide * 0.42, 0.02], rot: [-6, 0, -42] })
  for (const [x, long, lag] of [[0.1, 0.5, 0], [0.22, 0.36, 0.2], [0.34, 0.46, 0.4]] as const) {
    const swing = Math.sin((t - lag) * TAU) * 0.03
    k.tube([[x * 0.8, -wide * 0.7, 0.12], [x, -wide * 1.02, 0.2], [x + swing, -wide * 1.04 - long * 0.5, 0.18], [x + swing * 2, -wide * 1.02 - long, 0.14]], 0.035, 0.03, noodle)
  }
}

function strayLamp(k: Rig, at: V3, size: number) {
  k.at({ pos: at, rot: [0, 34, 0], scale: size }, () => {
    k.ball([0, 0, 0], [0.12, 0.14, 0.12], lanternLight)
    k.cone([0, 0.1, 0], [0, 0.26, 0], 0.13, lanternCap)
    k.ball([0, -0.14, 0], [0.09, 0.03, 0.09], lanternCap)
  })
}
const lanternLight = paint('#ffc24a', { glow: true })
const lanternCap = paint('#6a4a8c', { gloss: 0.3 })

// Small, and very sure of their string
function gloved(k: Rig, at: V3, turn: number, grip: number) {
  k.at({ pos: at, rot: [0, 0, turn] }, () => {
    k.ball([0, 0, 0], [0.13, 0.12, 0.11], nightGlove)
    for (const lift of [-0.06, 0.01, 0.08]) k.limb([-0.05, lift, 0.06], [-0.13 + grip * 0.05, lift + 0.01, 0.1 - grip * 0.02], 0.042, 0.038, nightGlove)
    k.limb([0.0, 0.08, 0.06], [-0.05, 0.16, 0.09], 0.045, 0.04, nightGlove)
  })
}

// A cloak of night. Its throat is drawn with a string, and it looks out of there
const nyumbra: Creature = {
  id: 'nyumbra', size: 1, gait: 'drift', life: { nod: 0 }, head: { at: [0, 2.2, 0.55], r: 1.1 },
  build(k, p) {
    const [ties, spills] = [p.special === 0.5 ? 1 : 0, p.special === 1 ? 1 : 0]
    const gulped = p.eat === 1 ? 1 : 0
    const lunge = p.strike
    const open = Math.max(0.2, 0.95 + wave(p, 0.03) + lunge * 0.2 + p.cast * 0.1 + p.joy * 0.05 + spills * 0.16 - p.wind * 0.56 - ties * 0.72 - gulped * 0.62 - p.sleep * 0.7 - p.sad * 0.2 - p.hurt * 0.12)
    const bow = 16 + wave(p, 4, 0.1) + lunge * 14 - p.wind * 20 + p.sad * 26 + p.sleep * 30 + p.eat * 10 - p.joy * 12 - p.cast * 10 - p.hurt * 16 - spills * 16 + ties * 6
    const high = wave(p, 0.04) - p.sleep * 0.34 - p.rest * 0.26 - p.sad * 0.16 - p.joy * 0.04 + p.cast * 0.06
    const throat: V3 = [0, 1.3 + high - lunge * 0.1, lunge * 0.24 - p.wind * 0.1]
    const gust = 0.16 + wave(p, 0.09, 0.15) + p.walk * 0.1 + p.joy * wave(p, 0.12) - p.hurt * 0.3 - (p.sleep + p.rest + p.sad) * 0.12
    const wide = 0.72 + p.cast * 0.12 + spills * 0.1 + p.rest * 0.12 + p.sleep * 0.14 - p.wind * 0.12
    cloak(k, p, throat, gust, wide)
    k.at({ pos: throat, rot: [bow, p.view === 'front' ? 6 : -4, wave(p, 2, 0.3) + p.hurt * 10 + p.sleep * 12] }, () => hood(k, p, open, spills, gulped))
    drawstring(k, p, throat, open)
    if (spills) for (const [x, y, z, size] of [[-1.34, 2.5, 0.5, 1.6], [1.4, 2.6, 0.3, 1.4], [1.3, 1.5, 0.8, 1.7], [-1.3, 1.3, 0.8, 1.3], [0.86, 3.24, 0.1, 1.2]] as const) strayLamp(k, [x, y, z], size)
    if (p.eat && !gulped) strayLamp(k, [0.02, 1.5, 1.24], 1.5)
  },
}

function cloak(k: Rig, p: Pose, [x, y, z]: V3, gust: number, wide: number) {
  const folds = 12
  const pooled = p.sleep + p.rest * 0.8
  const tips: [from: V3, to: V3][] = []
  k.soft(0.12, () => steps(folds).slice(0, -1).forEach((share, i) => {
    const turn = share * TAU + 0.2
    const [s, c] = [Math.sin(turn), Math.cos(turn)]
    const out = wide * (i % 2 ? 1 : 0.86)
    const flutter = wave(p, 0.04, share * 2)
    const low = [0.34, 0.16, 0.44, 0.24][i % 4]! + flutter - pooled * 0.12
    // Blown to one side, longest there
    const blown = gust * (1 + Math.max(0, s) * 1.8 - c * 0.3)
    const path: V3[] = [
      [x + s * 0.13, y - 0.02, z + c * 0.12], [x * 0.7 + s * 0.4, y * 0.74, z * 0.7 + c * 0.36],
      [x * 0.3 + s * out * 0.72 + blown * 0.35, y * 0.42, c * out * 0.64 + z * 0.3], [s * out + blown, low, c * out * 0.8 - 0.04],
    ]
    path.slice(1).forEach((to, n) => k.limb(path[n]!, to, [0.13, 0.17, 0.17][n]!, [0.17, 0.17, 0.12][n]!, cloakFold(p.t, i, n / 3, (n + 1) / 3)))
    tips.push([path[3]!, [s * out * 1.08 + blown * 1.7 + 0.08, Math.max(0.02, low - 0.22 + Math.max(0, s) * 0.12), c * out * 0.86 - 0.1]])
  }))
  // Torn, and still going where the wind went
  tips.forEach(([from, to], i) => k.cone(from, to, 0.125, i % 3 ? midnight : velvetFold))
  for (const [s, c, high, size] of [[1.02, 0.0, 0.42, 0.075], [1.12, -0.4, 0.62, 0.05], [1.3, 0.1, 0.24, 0.045]] as const) {
    k.ball([s * wide + gust * 2.4 + wave(p, 0.05, high), high + wave(p, 0.06, size * 9), c], size, size > 0.06 ? midnight : hem)
  }
}

const RIM = 0.96
// Cloth gathered at the string, wide where it looks out, with a tired peak
function hood(k: Rig, p: Pose, open: number, spills: number, gulped: number) {
  const reach = RIM * open
  const [middle, ahead] = [0.16 + reach * 0.86, 0.42 - Math.max(0, 1 - open) * 0.2]
  const rimAt = (turn: number, out: number, lift: number): V3 => {
    const [s, c] = [Math.sin(turn), Math.cos(turn)]
    const peak = Math.max(0, c) ** 5
    return [s * reach * out, middle + c * reach * (out + peak * 0.16), ahead + lift + peak * 0.12]
  }
  const ribs = 14
  k.soft(0.12, () => {
    k.ball([0, middle * 0.8, 0.02], [reach * 0.72 + 0.1, reach * 0.74 + 0.1, 0.24 + reach * 0.16], nightBack(p.t))
    steps(ribs).slice(0, -1).forEach((share, i) => {
      const turn = share * TAU
      const bulge: V3 = [Math.sin(turn) * reach * 0.74, middle * 0.86 + Math.cos(turn) * reach * 0.74, ahead * 0.3]
      k.limb([Math.sin(turn) * 0.12, 0.02, Math.cos(turn) * 0.1], bulge, 0.12, 0.13 + open * 0.07, i % 2 ? velvetPlain : velvetFold)
      k.limb(bulge, rimAt(turn, 0.98, -0.02), 0.13 + open * 0.07, 0.08 + open * 0.03, i % 2 ? velvetPlain : velvetFold)
    })
    const [tip, fold] = [rimAt(0, 0.96, -0.1), wave(p, 0.05, 0.4)]
    k.tube([tip, [tip[0] + 0.08, tip[1] + 0.1 * open, tip[2] - 0.24], [tip[0] + 0.24 + fold, tip[1] + 0.06 * open - p.sad * 0.16, tip[2] - 0.56], [tip[0] + 0.42 + fold * 2, tip[1] - 0.22 - p.sad * 0.16, tip[2] - 0.7]], 0.25 * open + 0.05, 0.05, velvetPlain)
  })
  const ripples = 40
  const lip = steps(ripples).map((share): V3 => {
    const ruffle = Math.sin(share * TAU * 10 + p.t * TAU)
    return rimAt(share * TAU, 1.04 + ruffle * 0.035, 0.06 + ruffle * 0.05)
  })
  k.tube(lip, 0.05 + open * 0.02, 0.05 + open * 0.02, hem)
  if (gulped) k.ball([0, middle + 0.04, ahead + 0.02], [0.2, 0.2, 0.16], swallowedGlow)
  k.at({ pos: [0, middle + reach * 0.03, ahead - 0.02] }, () => {
    const mood = p.blink || p.sleep ? 'shut' : p.joy ? 'glad' : 'open'
    const bright = 1.25 + p.cast * 0.25 + p.strike * 0.2 - p.sad * 0.25 - spills * 0.4
    k.ball([0, 0, 0], [reach * 0.98, reach * 1.04, 0.07], wellOf(k.skin ? BROTH : NIGHT, { t: p.t + p.cast * 0.5 + p.strike * 0.4, bright, look: [wave(p, 0.04, 0.2), -0.02 - p.sad * 0.2 - p.rest * 0.08], mood }))
    if (k.skin && open > 0.6) supper(k, reach, p.t)
  })
  if (open > 0.5) k.at({ pos: [-0.12, middle * 0.84, -0.26 - reach * 0.14], rot: [8, 180, -20], scale: 2.6 * reach }, () => k.plate(CRESCENT, 0.05, moonGold, { round: 0.02 }))
  if (k.skin) chopsticks(k, { pos: [0.0, middle + reach * 0.5, -0.2], rot: [0, -20, 40] }, 0.86, 7)
  k.wear([0.1, middle + reach * 0.96, ahead * 0.42], 0.24 + reach * 0.3, [-8, 0, -10])
}
const nightBack = (t: number) => paint(VELVET, velvetLook, ([x, y, z]) => (z > 0 ? null : starAt(x + 3, y + 3, t, 0.3, 0.3)))
const velvetPlain = paint(VELVET, velvetLook)
const swallowedGlow = paint('#ffc24a', { glow: true })

function drawstring(k: Rig, p: Pose, [x, y, z]: V3, open: number) {
  k.ring([x, y + 0.02, z], 0.235, 0.05, moonGold, [10, 0, 0])
  const pull = Math.max(0, 0.9 - open)
  k.both((side) => {
    const lift = p.joy * 0.62 + p.cast * 0.42 + p.strike * 0.2 - p.sad * 0.1 - p.sleep * 0.12
    const reach = p.eat && p.eat < 1 ? 1 : 0
    const sway = wave(p, 0.03, 0.25 + side * 0.1)
    const hand: V3 = [x + 0.4 + pull * 0.34 + p.joy * 0.3 + p.cast * 0.3 - reach * 0.24, y - 0.3 + lift - pull * 0.04 + sway + reach * 0.16, z + 0.48 + p.strike * 0.12 + reach * 0.34 - p.joy * 0.2]
    k.limb([x + 0.24, y - 0.42, z + 0.16], [hand[0] + 0.05, hand[1] - 0.04, hand[2] - 0.08], 0.15, 0.13, velvetFold)
    k.ball([hand[0] + 0.03, hand[1] - 0.02, hand[2] - 0.04], [0.13, 0.12, 0.12], hem)
    gloved(k, hand, 14 + lift * 40, 1 - p.joy)
    k.tube([[x + 0.12, y + 0.0, z + 0.2], [x + 0.2, y - 0.08 + lift * 0.3, z + 0.36], [hand[0] - 0.04, hand[1] + 0.02, hand[2] + 0.08]], 0.034, 0.034, moonGold)
    const end: V3 = [hand[0] - 0.02 + sway, hand[1] - 0.42, hand[2] + 0.06]
    k.tube([[hand[0] - 0.04, hand[1], hand[2] + 0.08], [hand[0] - 0.03, hand[1] - 0.2, hand[2] + 0.08], end], 0.034, 0.03, moonGold)
    k.plate(CRESCENT, 0.06, mote, { pos: [end[0], end[1] - 0.1, end[2]], rot: [0, 34, side * 24 + sway * 200], round: 0.02 })
  })
}

const PORCELAIN = '#fdeadf'
const porcelainLook = { shade: '#8a3a7a', gloss: 0.4 }
const petalRose = paint('#ff9dbd', { gloss: 0.15 }, ([x, y]) => (y > 0.54 ? petalTip : Math.abs(x) < 0.022 && y > 0.1 ? petalVein : null))
const petalPale = paint('#fbb9cb', { gloss: 0.15 }, ([x, y]) => (y > 0.45 ? petalCream : Math.abs(x) < 0.022 && y > 0.1 ? petalVein : null))
const petalTip = paint('#e0598f', { gloss: 0.15 })
const petalCream = paint('#fff0e2')
const petalVein = paint('#d9608f')
const gilded = paint('#f3bb45', { gloss: 0.5 })
const gildedDark = paint('#c08428', { gloss: 0.3 })
const keyLight = paint('#5fe3d2', { glow: true })
const pin = paint('#a0602c')
const inFlower = (x: number, y: number) => Math.hypot(x, y) < 0.15 + 0.13 * Math.abs(Math.cos(Math.atan2(x, y) * 2.5))
// The drum turns, and its pins pluck the tune
const drum = (t: number) => paint(PORCELAIN, porcelainLook, ([x, y, z]) => {
  const band = Math.abs(y + 0.32)
  if (band > 0.25) return z < 0 && inFlower(x, y - 0.32) ? (Math.hypot(x, y - 0.32) < 0.08 ? gilded : petalRose) : null
  if (band > 0.2) return gildedDark
  const [column, row] = [Math.atan2(x, z) * (16 / TAU) + t * 2 + 16, (y + 0.52) / 0.134]
  const pinned = scatter(Math.floor(column) % 8, Math.floor(row)) > 0.5
  return pinned && Math.abs(column % 1 - 0.5) < 0.17 && Math.abs(row % 1 - 0.5) < 0.32 ? pin : gilded
})
const petalOutline = (tall: number, wide: number) => smooth([[-wide * 0.45, 0], [wide * 0.45, 0], [wide, tall * 0.5], [wide * 0.62, tall * 0.86], [0, tall], [-wide * 0.62, tall * 0.86], [-wide, tall * 0.5]], 3)
const OUTER_PETAL = petalOutline(0.7, 0.28)
const INNER_PETAL = petalOutline(0.58, 0.23)

// The tip of the tongue has a face of its own while it sings
function diva(k: Rig, at: V3, voice: number) {
  k.at({ pos: at, rot: [0, 8, 0] }, () => {
    k.ball([0, 0, 0], [0.2, 0.19, 0.18], crimson)
    k.both(() => k.line([[0.05, 0.05, 0.19], [0.085, 0.08, 0.19], [0.13, 0.05, 0.17]], '#3a1030'))
    k.ball([0, -0.06, 0.17], [0.035 + voice * 0.03, 0.03 + voice * 0.045, 0.03], maw)
  })
}
const crimson = paint('#e8435f', { gloss: 0.4 })

const note = (k: Rig, at: V3, size: number) => k.at({ pos: at, rot: [0, 34, -8], scale: size }, () => {
  k.ball([0, 0, 0], [0.11, 0.085, 0.07], keyLight, [0, 0, 24])
  k.limb([0.09, 0.02, 0], [0.09, 0.36, 0], 0.024, 0.024, keyLight)
  k.plate([[0, 0], [0.14, -0.1], [0.13, -0.2], [0, -0.1]], 0.03, keyLight, { pos: [0.09, 0.37, 0], round: 0.01 })
})

// Music box with a lid of petals and a tongue that sings
const nyamelody: Creature = {
  id: 'nyamelody', size: 0.9, gait: 'drift', head: { at: [0, 1.3, 0.05], r: 1.1 },
  build(k, p) {
    const humming = p.special === 0.5
    const singing = p.special === 1
    const flare = 32 + wave(p, 4, 0.1) + p.cast * 22 + p.joy * 18 + (singing ? 30 : 0) - (humming ? 46 : 0) + (p.eat && p.eat < 1 ? 16 : 0) - (p.eat === 1 ? 50 : 0) - p.sleep * 58 - p.sad * 46 - p.wind * 54 + p.strike * 26 - p.hurt * 18
    const out = Math.max(0, 0.76 + wave(p, 0.04, 0.15) + p.cast * 0.06 - p.joy * 0.12 + (singing ? 0.14 : 0) - (humming || p.sleep || p.sad || p.wind || p.eat === 1 ? 1 : 0))
    const lash = p.strike
    const winding = p.t * 360 + p.wind * 60 + p.special * 200
    k.at({ pos: [0, 0.2 + wave(p, 0.045) - p.sleep * 0.05 + p.eat * 0.06, 0], rot: [0, 0, wave(p, 2, 0.2) + p.joy * wave(p, 6, 0.1)] }, () => {
      k.ball([0, 0.66, 0], [0.74, 0.6, 0.7], drum(p.t))
      k.ball([0, 0.1, 0], [0.4, 0.09, 0.38], gilded)
      k.ball([0, 0.0, 0], [0.12, 0.12, 0.12], gildedDark)
      hoop(k, 1.13, 0.5, 0.06, gilded)
      k.both(() => {
        k.eye([0.25, 0.88, 0.58], [0.36, 0.16, 1], [0.14, 0.17], { style: p.sad || p.rest ? 'calm' : 'bold', iris: '#d8783a', look: [0, p.sad * -0.6] })
        k.ball([0.45, 0.72, 0.54], [0.1, 0.06, 0.04], pinkCheek, [0, 40, 0])
      })
      k.ball([0, 0.48, 0.67], [0.1, 0.12, 0.05], gildedDark)
      k.ball([0, 0.51, 0.71], [0.05 + p.cast * 0.02, 0.055 + p.cast * 0.02, 0.03], keyLight)
      k.limb([0, 0.47, 0.72], [0, 0.42, 0.72], 0.028, 0.034, keyLight)

      k.limb([0.7, 0.62, 0], [0.88, 0.62, 0], 0.05, 0.045, gildedDark)
      k.at({ pos: [0.88, 0.62, 0], rot: [winding, 0, 0] }, () => {
        k.limb([0, 0, 0], [0.02, 0.24, 0], 0.045, 0.04, gilded)
        k.limb([0.02, 0.24, 0], [0.14, 0.24, 0], 0.035, 0.035, gildedDark)
        k.ball([0.17, 0.24, 0], 0.085, petalTip)
      })

      k.ball([0, 1.13, 0], [0.48, 0.05, 0.48], maw)
      for (let i = 0; i < 7; i++) {
        k.at({ rot: [0, 34 + (i * 360) / 7, 0] }, () => k.plate(OUTER_PETAL, 0.05, petalRose, { pos: [0, 1.12, 0.46], rot: [flare, 0, 0] }))
        k.at({ rot: [0, 34 + ((i + 0.5) * 360) / 7, 0] }, () => k.plate(INNER_PETAL, 0.05, petalPale, { pos: [0, 1.12, 0.38], rot: [flare * 0.62 - 6, 0, 0] }))
      }
      if (k.skin) chopsticks(k, { pos: [0.12, 1.3, -0.52], rot: [0, 0, 58] }, 0.78, 6)
      if (out <= 0.05 && !lash) k.wear([0, 1.62, 0], 0.3)
      else {
        const sway = wave(p, 0.1, 0.2) + (singing ? 0.08 : 0)
        const tip: V3 = lash ? [-0.12, 1.56 - lash * 0.2, 0.42 + lash * 0.72] : [sway, 1.16 + out * 0.88, 0.06]
        k.tube(curve([0, 1.1, 0], [0.22, 1.3 + out * 0.2, 0], lash ? [0, 2.0, 0.3] : [-0.26 + sway, 1.2 + out * 0.6, 0.02], tip), 0.16, 0.1, crimson)
        k.wear([tip[0], tip[1] - 0.04, tip[2]], 0.25, [-6, 0, 8])
        diva(k, tip, singing || p.cast ? 1 : p.strike || p.joy ? 0.7 : 0.25 + Math.max(0, wave(p, 0.5)))
      }
      k.both((side) => {
        const lift = p.joy * 0.45 + p.cast * 0.35 + (singing ? 0.5 : 0) - p.sad * 0.15 - p.sleep * 0.1
        const drift = wave(p, 0.07, 0.25 + side * 0.06)
        const end: V3 = side === 1 ? [1.06, 0.92 + lift * 0.7 + drift, 0.2] : [0.98, 0.5 + lift + drift, 0.28]
        k.tube(curve([0.5, 1.1, 0], [0.86, 1.2 + lift * 0.4, 0], [1.02, 0.9 + lift, 0.1], end), 0.04, 0.035, gilded)
        note(k, [end[0], end[1] - 0.06, end[2]], 0.9)
      })
      if (singing) for (const [x, y, z, size] of [[-0.72, 1.86, 0.3, 0.8], [0.52, 1.98, 0.1, 0.66]] as const) note(k, [x, y, z], size)
    })
  },
}

export const NEW_A: Creature[] = [cupidkodok, tboy, buoyant, nyaminyut, nyumbra, nyamelody]
