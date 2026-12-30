import { hex } from '../../kit/color.ts'
import { noise, random } from '../../scenes/kit/chance.ts'
import { bayer, pick, spread, tones } from '../../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../../scenes/kit/layer.ts'
import { count } from '../kit.ts'

const EDGE = hex('#0f0c22')
const TURN = Math.PI * 2
// Frames of one little film side by side
function film(width: number, height: number, frames: number, draw: (cell: Layer, t: number, frame: number) => void) {
  const strip = new Layer(width * frames, height)
  for (const frame of count(frames)) {
    const cell = new Layer(width, height)
    draw(cell, frame / frames, frame)
    strip.stamp(cell, frame * width, 0)
  }
  return strip
}

const PADS = {
  1: { top: ['#143a40', '#235a50', '#3f8262', '#8ac08a'], under: '#5a3a68', light: '#c8f0c0' },
  2: { top: ['#3c1f74', '#643a8e', '#9a64a8', '#e6acca'], under: '#8a3a78', light: '#ffe0f0' },
  3: { top: ['#0d1519', '#1c2b28', '#364536', '#9a6a44'], under: '#2e1c26', light: '#ffbe7a' },
} as const
// Large enough to carry one of you
export const PAD = { w: 116, h: 36 }
function pad(phase: 1 | 2 | 3) {
  const { top, under, light } = PADS[phase]
  const layer = new Layer(PAD.w, PAD.h)
  const ramp = spread(7, ...top)
  const [x, y, rx, ry] = [58, 15, 55, 13]
  layer.ellipse(x, y + 5, rx - 3, ry + 2, (px, py) => (bayer(px, py) > 0.45 ? EDGE : undefined))
  layer.ellipse(x, y + 3, rx, ry, hex(under))
  layer.ellipse(x, y, rx, ry, (px, py) => {
    const [u, v] = [(px - x) / rx, (py - y) / ry]
    const [far, angle] = [Math.hypot(u, v), Math.atan2(v, u)]
    if (Math.abs(angle - 0.62) < 0.13 && far > 0.1) return hex(under)
    if (far > 0.93) return hex(v < 0.2 ? light : top[3])
    const vein = Math.abs(Math.sin(angle * 5 + 0.4)) < 0.1 && far < 0.88
    return pick(ramp, 0.62 - v * 0.14 - u * 0.12 + (noise(px / 9, py / 4, 5) - 0.5) * 0.24 - (vein ? 0.2 : 0) - (far > 0.84 ? 0.14 : 0))
  })
  return layer
}

const AMBER = hex('#ffb648')
// Light of one lamp in the air around it
function halo() {
  const layer = new Layer(96, 96)
  for (const [reach, alpha] of [[47, 26], [38, 46], [29, 72], [21, 104]] as const) layer.ellipse(47.5, 47.5, reach, reach, (x, y) => {
    layer.set(x, y, AMBER, alpha)
    return undefined
  })
  return layer
}
// And in the water below
const gleam = () => film(22, 60, 4, (cell, t) => {
  for (let y = 0; y < 60; y++) {
    const fade = 1 - y / 60
    const wide = (3 + 7 * Math.sin(Math.min(1, y / 40) * 2.2)) * (0.45 + 0.55 * noise(y / 2.4, t * 6 + 3, 9))
    const shift = Math.sin(y * 0.55 + t * TURN) * 1.6
    if (noise(y * 0.9, Math.floor(t * 4) + 5, 3) < 0.36 + y / 200) continue
    for (let x = Math.round(11 + shift - wide); x <= 11 + shift + wide; x++) cell.set(x, y, Math.abs(x - 11 - shift) < wide * 0.4 ? hex('#fff0b8') : AMBER, Math.round(fade * 170 + 20))
  }
})

const flare = () => film(40, 40, 6, (cell, t) => {
  const [core, long] = [7 * (1 - t), 8 + t * 12]
  for (const i of count(8)) {
    const angle = (i / 8) * TURN + 0.2
    const from = long * t * 0.9 + 3
    cell.line([[20 + Math.cos(angle) * from, 20 + Math.sin(angle) * from], [20 + Math.cos(angle) * long, 20 + Math.sin(angle) * long]], i % 2 ? hex('#ffe9a0') : AMBER, 2.2 * (1 - t))
  }
  if (core > 1) cell.ellipse(20, 20, core, core, hex('#fffbe6'))
})
const puff = () => film(40, 40, 6, (cell, t, frame) => {
  const smoke = spread(5, '#4a4a78', '#8a8ab4', '#d6d4ec')
  const next = random('puff')
  for (const i of count(6)) {
    const [side, luck] = [(next() - 0.5) * 2, next()]
    const r = (3 + luck * 4) * Math.sin(Math.min(1, 0.25 + t) * Math.PI) * 1.1
    if (r > 0.8 && (frame < 4 || i % 2)) cell.ellipse(20 + side * (4 + t * 9), 30 - t * (14 + luck * 12), r, r, pick(smoke, 0.8 - t * 0.4 - side * 0.2))
  }
  cell.rim(hex('#f4f0ff'), smoke[0]!, 0.4)
})

const LID = { w: 480, h: 72 }
// What you see last: your own lashes
function lid() {
  const layer = new Layer(LID.w, LID.h)
  const dark = tones('#07051a', '#120b2c', '#2a1a4c', '#6a4888')
  const edgeAt = (x: number) => 20 + 30 * Math.sin((x / LID.w) * Math.PI) ** 0.8
  layer.fill(0, 0, LID.w - 1, LID.h - 1, (x, y) => {
    const up = edgeAt(x) - y
    return up < 0 ? undefined : up < 1.5 ? dark[3] : up < 4 ? dark[2] : up < 9 ? (bayer(x, y) < 1 - (up - 4) / 5 ? dark[1] : dark[0]) : dark[0]
  })
  const next = random('lashes')
  for (let x = 14; x < LID.w; x += 9 + next() * 5) {
    const [y, lean, long] = [edgeAt(x), (x / LID.w - 0.5) * 16, 9 + next() * 8]
    layer.line(curve([[x, y - 2], [x + lean * 0.3, y + long * 0.6], [x + lean, y + long]], 6), dark[0]!, (t) => 2.6 * (1 - t * 0.7))
  }
  return layer
}

// A thought, and room in it for what the dream has heard
function bubble() {
  const layer = new Layer(48, 58)
  const [fill, light, line] = tones('#f6e6ff', '#ffffff', '#5a3488')
  const balls: [number, number, number][] = [[14, 20, 11], [25, 15, 13], [35, 21, 11], [24, 27, 13], [13, 27, 9], [36, 28, 9]]
  for (const [ink, more] of [[line!, 2], [fill!, 0]] as const) for (const [x, y, r] of balls) layer.ellipse(x, y, r + more, r + more, ink)
  layer.line(curve([[7, 17], [13, 9], [22, 5]], 6), light!, 2)
  for (const [x, y, r] of [[33, 45, 3.6], [40, 52, 2.4]] as const) {
    layer.ellipse(x, y, r + 1.4, r + 1.4, line!)
    layer.ellipse(x, y, r, r, fill!)
  }
  return layer
}

const BEAD = ['..kkkkk..', '.klllaak.', 'kllwwaaak', 'klwwwaaak', 'klwwaaaak', 'kaaaaaabk', 'kaaaaabbk', '.kaabbbk.', '..kkkkk..']
function bead() {
  const layer = new Layer(9, 9)
  const inks: Record<string, ReturnType<typeof hex>> = { k: hex('#5a3488'), l: hex('#fbf2ff'), w: hex('#ffffff'), a: hex('#f0dcfc'), b: hex('#cbaae6') }
  BEAD.forEach((row, y) => [...row].forEach((c, x) => { if (inks[c]) layer.set(x, y, inks[c]) }))
  return layer
}

const NOTES = [
  ['....kkk.', '...kaak.', '...kakak', '...kak.k', '...kak..', '.kkkak..', 'kaaaak..', 'kaaaak..', '.kkkk...'],
  ['..kkkkkkk', '..kaaaaak', '..kakkkak', '..kak.kak', '..kak.kak', 'kkkakkkak', 'kaakkaaak', 'kaakkaak.', '.kk..kk..'],
  ['...kk..', '..kaak.', '..kakak', '..kakkk', 'kkkak..', 'kaaak..', 'kaaak..', '.kkk...'],
]
// Its tune, as far as one can see it
const notes = () => film(12, 12, 3, (cell, _t, frame) => cell.sprite(NOTES[frame]!, { k: hex('#4a2f7a'), a: hex('#ffe9f4') }, 1, 1))
const petals = () => film(10, 8, 4, (cell, _t, frame) => {
  const tilt = [0, 0.7, 1.5, 2.3][frame]!
  const [dx, dy] = [Math.cos(tilt), Math.sin(tilt)]
  cell.fill(0, 0, 9, 7, (x, y) => {
    const [u, v] = [((x - 4.5) * dx + (y - 3.5) * dy) / 4.4, (-(x - 4.5) * dy + (y - 3.5) * dx) / 2]
    return u * u + v * v > 1 ? undefined : hex(v < -0.1 ? '#fff0f7' : u > 0.4 ? '#d989b6' : '#f3bcd6')
  })
})

// Falls off when it gets too late, still alight
function fallen() {
  const layer = new Layer(28, 40)
  const [brass, shine] = tones('#8a6430', '#f0c878')
  layer.line([[14, 0], [14, 8]], hex('#8a7a9c'))
  layer.poly([[14, 5], [22, 14], [6, 14]], (x) => (x < 14 ? shine : brass))
  layer.ellipse(14, 23, 12, 11, hex('#ff9d3c'))
  layer.ellipse(13, 22, 9.5, 8.5, hex('#ffd27a'))
  layer.ellipse(12, 21, 6, 5.5, hex('#fff6d4'))
  layer.ellipse(14, 35, 3, 1.6, brass!)
  layer.outline(EDGE)
  return layer
}

// Hangs behind whoever comes walking out of the dream
const mist = () => {
  const layer = new Layer(150, 40)
  layer.fill(0, 0, 149, 39, (x, y) => {
    const body = 1 - ((x - 75) / 74) ** 2 - ((y - 22) / 17) ** 2
    const veil = body + (noise(x / 17, y / 5, 8) - 0.5) * 1.1
    if (veil > 0.12) layer.set(x, y, hex(veil > 0.7 ? '#fff0fa' : '#e0b4e0'), veil > 0.7 ? 150 : 90)
    return undefined
  })
  return layer
}

const sheepInks = { k: hex('#4a2f7a'), w: hex('#fff4fb'), p: hex('#eabfe0'), f: hex('#6a4a92') }
const SHEEP = [
  ['...kkkkkk...', '..kwwwwwwkk.', '.kwwwwwwkffk', '.kwwwwwwkffk', '.kpwwwwwkkk.', '..kpppppk...', '...f.f.f....', '...f...f....'],
  ['...kkkkkk...', '..kwwwwwwkk.', '.kwwwwwwkffk', '.kwwwwwwkffk', '.kpwwwwwkkk.', '..kpppppk...', '..f.f..f.f..', '.f........f.'],
]
// Somebody has to be counted
const sheep = () => film(14, 10, 2, (cell, _t, frame) => cell.sprite(SHEEP[frame]!, sheepInks, 1, 1))

export const MOBILE = { w: 172, h: 92, frames: 8 }
const HUNG: { x: number; long: number; late: number; draw: (cell: Layer, x: number, y: number) => void }[] = [
  { x: 18, long: 30, late: 0.1, draw: (cell, x, y) => cell.sprite(['...s...', '...s...', '..sSs..', 'sssSsss', '.sSSSs.', '..sSs..', '.ss.ss.', '.s...s.'], { s: hex('#c99a4a'), S: hex('#ffe09a') }, x - 3, y) },
  { x: 52, long: 46, late: 0.32, draw: (cell, x, y) => cell.sprite(SHEEP[0]!, { k: hex('#1a2244'), w: hex('#c9cce6'), p: hex('#8088b4'), f: hex('#39406c') }, x - 6, y) },
  { x: 88, long: 26, late: 0.55, draw: (cell, x, y) => {
    cell.ellipse(x, y + 8, 8, 8, hex('#e8e4c4'))
    for (let py = y; py < y + 17; py++) for (let px = x - 9; px < x + 10; px++) if (Math.hypot(px - x - 3.6, py - y - 5.6) < 6.8) cell.set(px, py, [0, 0, 0], 0)
  } },
  { x: 122, long: 42, late: 0.74, draw: (cell, x, y) => cell.sprite(['.....w......', '....ww......', '...wwwW.....', '..wwwwWW....', '.....m......', 'bbbbbbbbbbb.', '.bBBBBBBBb..', '..bbbbbbb...'], { w: hex('#c9cce6'), W: hex('#8088b4'), m: hex('#5a4a58'), b: hex('#5c3c4c'), B: hex('#8a5c5a') }, x - 6, y) },
  { x: 154, long: 24, late: 0.9, draw: (cell, x, y) => cell.sprite(['...gg...g', '.gGGGGg.g', 'gGkGGGGgg', '.gGGGGg.g', '...gg...g'], { g: hex('#2f6c74'), G: hex('#78b8ac'), k: hex('#0b1626') }, x - 4, y) },
]
// Somebody hung it there, long ago, and very high up
const mobile = () => film(MOBILE.w, MOBILE.h, MOBILE.frames, (cell, t) => {
  const wood = spread(4, '#141c36', '#2c3a58', '#5a6a80')
  const string = hex('#3c4e6e')
  const tilt = Math.sin(t * TURN) * 2
  const barAt = (x: number) => 24 + ((x - 86) / 86) * tilt - Math.sin((x / 172) * Math.PI) * 5
  cell.line([[86, 0], [86, barAt(86)]], string)
  cell.line([[86, 6], [30, barAt(30)]], string)
  cell.line([[86, 6], [142, barAt(142)]], string)
  const bar = count(35).map((i): Point => [2 + i * 4.94, barAt(2 + i * 4.94)])
  cell.line(bar, wood[0]!, 4.4)
  cell.line(bar.map(([x, y]): Point => [x, y - 0.8]), wood[2]!, 2)
  for (const { x, long, late, draw } of HUNG) {
    const [sway, top] = [Math.sin((t - late) * TURN) * 2.4, barAt(x)]
    const foot: Point = [Math.round(x + sway), Math.round(top + long)]
    cell.line([[x, top + 2], foot], string)
    draw(cell, foot[0], foot[1])
  }
})

export const PROP_PICTURES: Record<string, () => Layer> = {
  pad1: () => pad(1), pad2: () => pad(2), pad3: () => pad(3), halo, gleam, flare, puff, lid, bubble, bead, notes, petals, fallen, mist, sheep, mobile,
}
