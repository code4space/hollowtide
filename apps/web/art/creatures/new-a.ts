import type { V2, V3 } from '../kit/math.ts'
import { paint, smooth, tint, wave, type Creature, type Material, type Rig } from '../kit/rig.ts'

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

const VELVET = '#4a3a94'
const velvetLook = { shade: '#150c33', gloss: 0.15 }
const velvetFold = paint('#3a2c7a', velvetLook)
const velvetDeep = paint('#2c2160', velvetLook)
const hem = paint('#c3a6ff', { gloss: 0.2 })
const moonGold = paint('#f5bd4a', { gloss: 0.5 })
const mote = paint('#fff0b8', { glow: true })
const starlight = paint('#fff8dc', { glow: true })
const farStar = paint('#8f7ff0', { glow: true })
const starAt = (x: number, y: number, t: number, grid = 0.17) => {
  const [column, row] = [Math.floor(x / grid), Math.floor(y / grid)]
  const chance = scatter(column, row)
  if (chance < 0.45) return null
  const [dx, dy] = [x / grid - column - 0.3 - chance * 0.4, y / grid - row - 0.3 - scatter(row, column) * 0.4]
  const size = 0.13 + 0.12 * Math.abs(Math.sin((t + chance) * Math.PI))
  return Math.hypot(dx, dy) < size ? (chance > 0.62 ? starlight : farStar) : null
}
const skyOf = (colours: string[], light: string, shade: string) => ({
  deeps: colours.map((color) => paint(color, { glow: true, light, shade })), look: { glow: true, light, shade }, lining: colours[1]!,
})
const NIGHT = skyOf(['#120a2e', '#1e1247', '#3a2380', '#6a45c8'], '#7a5ae0', '#070318')
const BROTH = skyOf(['#8a3f16', '#a8541c', '#d17f2a', '#f3b04a'], '#ffd98a', '#4a1c10')
type Sky = typeof NIGHT
const throatOfStars = (sky: Sky, t: number, wide: number) => paint(sky.deeps[0]!.color, sky.look, ([x, , z]) => {
  const far = Math.hypot(x, z)
  if (far < 0.13) return starlight
  const arm = Math.sin(Math.atan2(x, z) * 2 + far * 7 - t * TAU)
  return starAt(x * wide, z * wide, t) ?? sky.deeps[arm > 0.55 - (1 - far) * 0.5 ? (far < 0.5 ? 3 : 2) : far < 0.75 ? 1 : 0]!
})
const nightCloth = (sky: Sky, outside: string, t: number, shift: number) => {
  const inside = paint(sky.lining, sky.look)
  return paint(outside, velvetLook, ([x, y, z]) => (y > 0.6 ? hem : z < 0 ? starAt(x + shift, y, t) ?? inside : null))
}
const fishcake = paint('#fff6ea', { gloss: 0.2 }, ([x, , z]) => {
  const far = Math.hypot(x, z)
  return Math.abs(((far * 1.7 - Math.atan2(x, z) / TAU + 2) % 1) - 0.5) < 0.17 && far < 0.8 ? fishcakeSwirl : null
})
const fishcakeSwirl = paint('#ff7f9c')
const yolk = paint('#ffb02e', { gloss: 0.6 })
const nori = paint('#1f4a3c', { grain: 0.12 })
// What the bag had in mind around midnight
const supper = (k: Rig, wide: number) => {
  k.ball([wide * 0.62, 0.38, wide * 0.5], [0.2, 0.05, 0.2], fishcake)
  k.ball([-wide * 0.7, 0.37, wide * 0.1], [0.19, 0.06, 0.16], letter)
  k.ball([-wide * 0.7, 0.42, wide * 0.1], [0.09, 0.05, 0.08], yolk)
  k.plate([[-0.2, 0], [0.2, 0], [0.22, 0.52], [-0.18, 0.5]], 0.04, nori, { pos: [wide + 0.16, 0.24, -0.12], rot: [-12, 50, -34] })
}

// Great dark bag with the night sky down its throat
const nyumbra: Creature = {
  id: 'nyumbra', size: 0.98, gait: 'drift', head: { at: [0, 1.35, 0.1], r: 1.15 },
  build(k, p) {
    const drawing = p.special === 0.5
    const gaping = p.special === 1
    const open = Math.max(-0.5, 0.45 + wave(p, 0.05) + p.strike * 0.55 + p.cast * 0.25 + p.joy * 0.2 + p.special * 0.6 + (p.eat && p.eat < 1 ? 0.4 : 0) - (p.eat === 1 ? 0.75 : 0) - p.sleep * 0.8 - p.sad * 0.4 - p.wind * 0.2)
    const bend = 26 + wave(p, 3, 0.12) + p.strike * 34 - p.wind * 24 - p.hurt * 16 + p.sad * 30 + p.sleep * 34 + (gaping ? 20 : 0) - p.joy * 8
    const plump = p.wind * 0.06 + (p.eat === 1 ? 0.08 : 0) + (drawing ? 0.05 : 0) + p.breath * 0.01
    const strength = 0.32 + Math.max(0, wave(p, 1)) * 0.05 + p.cast * 0.14 + p.special * 0.12 - p.sad * 0.16 - p.sleep * 0.1
    k.at({ pos: [0, 0.2 + wave(p, 0.04) - p.sleep * 0.16 - p.sad * 0.08 - (gaping ? 0.1 : 0), 0], scale: [1 + plump, 1 + plump * 0.5, 1 + plump] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0.72, 0], [0.86, 0.6, 0.78], echo(VELVET, velvetLook, [0.86, 0.6], p.t, strength, velvetDeep))
        k.ball([0, 1.08, 0], [0.6, 0.48, 0.55], paint(VELVET, velvetLook, ([x, y, z]) => (y > 0.25 && Math.sin(Math.atan2(x, z) * 9) > 0.45 ? velvetFold : null)))
      })
      for (const turn of [40, 160, 280]) k.at({ rot: [0, turn, 0] }, () => {
        const sway = wave(p, 0.09, turn / 400)
        k.tube(curve([0, 0.42, 0.3], [0, 0.0, 0.42], [0.1 + sway, -0.2, 0.4], [0.36 + sway * 1.4, 0.02, 0.44]), 0.2, 0.02, velvetDeep)
      })
      k.at({ pos: [0.04, 0.82, -0.75], rot: [8, 180, 24], scale: 1.7 }, () => k.plate(CRESCENT, 0.06, hem))
      if (p.strike < 1) k.both(() => k.eye([0.29, 1.0, 0.56], [0.4, 0.1, 1], [0.17, 0.17], { style: p.sad || p.rest ? 'calm' : 'sly', iris: '#ffb52e', white: '#fff3c4', dark: '#1a0f33', look: [0, p.sad * -0.5] }))
      k.at({ pos: [0, 1.5 + (gaping ? 0.16 : 0), 0.02 - (gaping ? 0.1 : 0)], rot: [bend, 0, wave(p, 3, 0.2) + p.sleep * 24] }, () => {
        const wide = 0.27 + Math.max(0, open) * 0.24
        const sky = k.skin ? BROTH : NIGHT
        k.limb([0, -0.2, 0], [0, -0.06, 0], 0.36, 0.26, velvetFold)
        k.ring([0, 0.1, 0], wide + 0.05, 0.07, moonGold)
        if (open > 0) k.ball([0, 0.3, 0], [wide + 0.12 + open * 0.13, 0.05, wide + 0.12 + open * 0.13], throatOfStars(sky, p.t, wide + 0.3))
        frill(k, 9, wide, 14 + open * 36, 0.72, 1, [0, 1, 2].map((i) => nightCloth(sky, i === 1 ? '#3a2c7a' : VELVET, p.t, i * 0.31)))
        k.both((side) => {
          const lift = p.joy * 0.4 + p.cast * 0.3 + p.special * 0.3 + p.wind * 0.3 - p.sad * 0.2
          const sway = wave(p, 0.07, 0.25 + side * 0.05)
          const out = Math.max(0, open) * 0.16
          const end: V3 = [0.96 + out + sway * 0.4, -0.5 + lift * 1.3 + sway - p.strike * 0.1, 0.2 + p.strike * 0.3]
          k.tube(curve([wide + 0.06, 0.04, 0], [wide + 0.42, 0.1, 0.02], [1.1 + out, 0.12 + lift, 0.1], end), 0.045, 0.04, moonGold)
          k.plate(CRESCENT, 0.06, mote, { pos: [end[0], end[1] - 0.15, end[2]], rot: [-bend, 34, side * 24 + sway * 120], round: 0.025 })
        })
        if (open > 0.3) for (let i = 0; i < 5; i++) {
          const fall = (p.t + i / 5) % 1
          const angle = i * 2.4 + fall * 3
          const reach = (1 - fall) * (0.62 + p.special * 0.2)
          k.ball([Math.sin(angle) * reach, 0.46 + (1 - fall) * (0.42 - p.joy * 0.2), Math.cos(angle) * reach], 0.022 + (1 - fall) * 0.022, mote)
        }
        if (k.skin && open > 0) supper(k, wide)
        if (k.skin) chopsticks(k, { pos: [-0.12 - wide * 0.5, 0.62, 0.2], rot: [0, 28, -9] }, 0.56, 4)
        k.wear([wide + 0.2, 0.34, -0.2], 0.46, [-16, 0, -48])
      })
    })
  },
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
