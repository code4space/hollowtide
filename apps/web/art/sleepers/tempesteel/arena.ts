import { hex } from '../../kit/color.ts'
import type { Canvas } from '../../kit/png.ts'
import { render } from '../../kit/render.ts'
import { Rig } from '../../kit/rig.ts'
import { house, post, rope } from '../../scenes/kit/built.ts'
import { noise, random } from '../../scenes/kit/chance.ts'
import { mix, spread, tones, type Ramp } from '../../scenes/kit/color.ts'
import { stack } from '../../scenes/kit/landmarks.ts'
import { curve, Layer, type Point } from '../../scenes/kit/layer.ts'
import { glints, glow, haze } from '../../scenes/kit/light.ts'
import { pebbles, rock, sky, stars, streak, tuft, type Ball } from '../../scenes/kit/nature.ts'
import { MOON, viewFrom } from '../giant.ts'
import { basalt } from './rock.ts'
import { ROCK } from './shapes.ts'
import { bellies, columns, curtain, heap, INK, roll, whirl } from './weather.ts'

export const ARENA = { w: 512, h: 400, ground: 150 }
const { w: W, h: H, ground: HORIZON } = ARENA

interface Mood { sky: string[]; clouds: string[]; lip: string[]; stone: string[]; sea: string[]; mist: string; shine: string; pools: number }
const SULPHUR: Mood = {
  sky: ['#141a3a', '#212a52', '#3a406a', '#6a5f78', '#a98468', '#e0ac5e', '#f7d684'], clouds: ['#141935', '#1d2447', '#2a335c', '#3b4570', '#525c86', '#727b9e'],
  lip: ['#3b4066', '#6c5c70', '#a3795f', '#d9a458', '#f6d27e'], stone: ['#1b1c3c', '#272a50', '#373b62', '#4a4e74', '#646585', '#878296'], sea: ['#3a4268', '#2c355e', '#222a50', '#191f42'], mist: '#8d7a7c', shine: '#ffe2a0', pools: 0.27,
}
const DARK: Mood = {
  sky: ['#0a1024', '#101a36', '#17294a', '#22405f', '#3a6675', '#74a49a'], clouds: ['#0c1228', '#131c3a', '#1c2a4e', '#283d62', '#395677', '#56798f'],
  lip: ['#1c2a4e', '#2f4a68', '#4c7583', '#84aeac'], stone: ['#0d1630', '#14223f', '#1e3150', '#2b4462', '#3d5c76', '#5b7f90'], sea: ['#274860', '#1b3550', '#142842', '#0d1c34'], mist: '#3f6a78', shine: '#d2fff0', pools: 0.42,
}
// Painted lighter than it looks, the weather lays a shade over it
const HOLLOW: Mood = {
  sky: ['#26407c', '#2f5a9a', '#4a86bd', '#86c0dc', '#c9ecee', '#f2fff6'], clouds: ['#2c3d74', '#3a5190', '#4f6caa', '#6e8cc4', '#96b2da', '#c4d8ec', '#f0f8ff'],
  lip: [], stone: ['#26345f', '#35487a', '#486093', '#6480ae', '#8aa5c8', '#bacfe2'], sea: ['#6fa9c9', '#4d84b2', '#386799', '#2a4d80'], mist: '#9cc4de', shine: '#ffffff', pools: 0.42,
}

const shelf = (mood: Mood) => {
  const layer = new Layer(W, H)
  sky(layer, HORIZON + 6, spread(16, ...mood.sky))
  layer.fill(0, HORIZON + 7, W - 1, H - 1, hex(mood.sky.at(-2)!))
  return layer
}

// Air like warm brass, and one very long cloud coming in over it
function lowering() {
  const layer = shelf(SULPHUR)
  const [inks, lip] = [spread(9, ...SULPHUR.clouds), spread(7, ...SULPHUR.lip)]
  const next = random('low')
  for (let i = 0; i < 9; i++) streak(layer, next() * W, 104 + next() * 30, 70 + next() * 160, spread(4, '#8b6b6c', '#d9a660', '#fbe3a2'), `far${i}`, 1.5 + next() * 2)
  curtain(layer, 96, 92, HORIZON, 110, hex('#5b5674'), -26, 0.9)
  curtain(layer, 440, 96, HORIZON, 80, hex('#6a5f76'), -20, 0.7)
  roll(layer, inks, { top: (x) => 56 + Math.sin(x / 90 + 2) * 7, bottom: (x) => 104 + Math.sin(x / 66) * 8, seed: 12, lip })
  roll(layer, inks, { top: (x) => 14 + Math.sin(x / 120) * 8, bottom: (x) => 72 + Math.sin(x / 80 + 1) * 9, seed: 5, lip: inks.slice(3) })
  roll(layer, inks.slice(0, 7), { top: () => -40, bottom: (x) => 30 + Math.sin(x / 70 + 4) * 6, seed: 31, lip: inks.slice(2, 6) })
  return layer
}
// The lid is on
function lid() {
  const layer = shelf(DARK)
  const inks = spread(9, ...DARK.clouds)
  for (const [x, wide, lean, amount] of [[60, 150, -44, 1], [230, 90, -36, 0.8], [400, 190, -50, 1.1]] as const) curtain(layer, x, 70, HORIZON + 4, wide, hex('#142a44'), lean, amount)
  bellies(layer, [...heap('lid far', 30, W, [70, 92], [12, 26])], inks.slice(1, 7), 8)
  bellies(layer, [...heap('lid', 26, W, [20, 66], [26, 46]), ...heap('lid top', 14, W, [-10, 10], [46, 66])], inks, 3)
  return layer
}
// Seen from the middle of it
function hollow() {
  const layer = shelf(HOLLOW)
  const inks = spread(11, ...HOLLOW.clouds)
  const wall = new Layer(W, H)
  whirl(wall, inks, { x: 256, y: 8, rx: 420, ry: 96, seed: 14 })
  for (let y = HORIZON + 6; y < H; y++) for (let x = 0; x < W; x++) wall.set(x, y, [0, 0, 0], 0)
  layer.stamp(wall)
  haze(hex(HOLLOW.mist), (_x, y) => Math.max(0, 0.6 - (HORIZON - y) / 44), true)(layer)
  return layer
}

// The opening itself, and somebody small and round looking down through it
export const PUPIL = { w: 300, h: 232, x: 150, y: 112 }
function pupil() {
  const { w, h, x: cx, y: cy } = PUPIL
  const layer = new Layer(w, h)
  const night = spread(12, '#0a1438', '#122658', '#1e4584', '#3a78ae', '#7cbbd6', '#d6f6f4')
  layer.ellipse(cx, cy, 143, 108, (x, y) => {
    const far = Math.hypot((x - cx) / 143, (y - cy) / 108)
    return night[Math.min(11, Math.floor(far ** 1.7 * 12 + (noise(x / 9, y / 9, 3) - 0.5) * 0.8))]
  })
  stars(layer, h, 210, tones('#6d9ad0', '#c4e6ff', '#fffbe8'), 'eye')
  layer.each((color, x, y) => (Math.hypot((x - cx) / 143, (y - cy) / 108) > 0.86 ? mix(color, hex('#cdeef2'), 0.42) : undefined))
  const wall = new Layer(w, h)
  whirl(wall, spread(11, ...HOLLOW.clouds), { x: cx, y: cy, rx: 122, ry: 90, seed: 21 })
  wall.each((_color, x, y) => {
    const far = Math.hypot((x - cx) / 148, (y - cy) / 113) + (noise(x / 7, y / 6, 9) - 0.5) * 0.14
    if (far > 1) wall.set(x, y, [0, 0, 0], 0)
    return undefined
  })
  layer.each((_color, x, y) => {
    if (Math.hypot((x - cx) / 143, (y - cy) / 108) > 0.97 && !wall.has(x, y)) layer.set(x, y, [0, 0, 0], 0)
    return undefined
  })
  layer.stamp(wall)
  glow(layer, cx - 34, cy - 44, 44, hex('#bfe4ff'), { strength: 0.5, rings: 5 })
  layer.ellipse(cx - 34, cy - 44, 13, 13, hex('#fffbe8'))
  layer.ellipse(cx - 30, cy - 41, 9, 8, hex('#e3ecf6'))
  layer.ellipse(cx - 38, cy - 49, 3, 2.4, hex('#d3def0'))
  return layer
}

const VERDIGRIS = hex('#4fb59a')
// Somebody wanted to know where the wind comes from
function vane(layer: Layer, x: number, y: number, size: number, way: 1 | -1, inks: Ramp) {
  layer.line([[x, y], [x, y - size]], inks[1]!, Math.max(1, size / 14))
  const top = y - size
  layer.line([[x - size * 0.42 * way, top], [x + size * 0.42 * way, top]], inks[2]!, Math.max(1, size / 16))
  layer.poly([[x - size * 0.62 * way, top], [x - size * 0.36 * way, top - size * 0.13], [x - size * 0.36 * way, top + size * 0.13]], inks[3]!)
  layer.poly([[x + size * 0.28 * way, top], [x + size * 0.5 * way, top - size * 0.17], [x + size * 0.5 * way, top + size * 0.17]], inks[2]!)
  layer.ellipse(x, top - size * 0.12, size * 0.1, size * 0.1, inks[4]!)
}

interface Far { mist: string; amount: number; window: string; sea: string[]; shine: string; stone: Ramp; turf: Ramp }
const FARS: Record<1 | 2 | 3, Far> = {
  1: { mist: '#a88470', amount: 0.3, window: '#fff0b0', sea: SULPHUR.sea, shine: '#ffdf94', stone: spread(6, '#1e1f44', '#34375f', '#565679', '#8a7d8a'), turf: spread(5, '#26364a', '#4a5f58', '#8f9a68') },
  2: { mist: '#2c4d62', amount: 0.42, window: '#ffd678', sea: DARK.sea, shine: '#9fd0c8', stone: spread(6, '#0e1733', '#1c2c4c', '#34506c', '#5b7c8c'), turf: spread(5, '#10283a', '#23484e', '#477468') },
  3: { mist: '#a9d0e6', amount: 0.42, window: '#fff3c0', sea: HOLLOW.sea, shine: '#ffffff', stone: spread(6, '#32467c', '#4a669a', '#7292bc', '#a9c4dc'), turf: spread(5, '#3a6a86', '#62a09c', '#a6d2b0') },
}
const FARS_COPPER = tones('#4a2f44', '#7a4a4a', '#a8644a', '#c98458', '#e0a878')
function distance(phase: 1 | 2 | 3) {
  const { mist, amount, window, sea, shine, stone, turf } = FARS[phase]
  const layer = new Layer(W, H)
  const veil = hex(mist)
  layer.fill(0, HORIZON - 14, W - 1, H - 1, (_x, y) => spread(8, ...sea)[Math.min(7, Math.floor((y - HORIZON + 14) / 4))])
  glints(layer, HORIZON - 14, HORIZON + 30, hex(shine), { seed: 9, share: 0.3, amount: 0.5 })
  const back = new Layer(W, H)
  for (const [x, top, wide, seed] of [[28, 92, 20, 3], [58, 108, 14, 4], [304, 110, 12, 5], [330, 98, 18, 6], [476, 88, 22, 7], [500, 104, 14, 8], [214, 112, 13, 11]] as const) {
    stack(back, x, top, wide, HORIZON - 6, stone, turf, seed)
    vane(back, x + (seed % 3) - 1, top, 11 + (seed % 3) * 3, 1, FARS_COPPER)
  }
  haze(veil, amount + 0.16)(back)
  layer.stamp(back)
  const near = new Layer(W, H)
  stack(near, 128, 82, 58, HORIZON + 2, stone, turf, 21)
  stack(near, 176, 106, 24, HORIZON + 3, stone, turf, 22)
  stack(near, 92, 112, 20, HORIZON + 3, stone, turf, 23)
  // Lessons go on whatever the weather
  house(near, {
    x: 120, base: 84, width: 28, height: 12, front: 0.5, roof: 0.6, seed: 'school', walls: spread(5, '#5a4a62', '#9a8480', '#d8c2a0'), tiles: spread(5, '#39506a', '#6d8ea2', '#b8d2d8'),
    windows: { frame: hex('#4a3a52'), pane: hex(window), bright: hex('#fffbe0') }, dark: { frame: hex('#4a3a52'), pane: hex('#2a2f52'), bright: hex('#3c4470') }, planks: true, gap: 8, pane: 4,
  })
  vane(near, 134, 76, 14, 1, FARS_COPPER)
  rope(near, [150, 82], [172, 105], 4, stone[1]!)
  haze(veil, amount * 0.55)(near)
  layer.stamp(near)
  glow(layer, 112, 80, 20, hex('#ffcc66'), { strength: phase === 1 ? 0.4 : 0.62, rings: 4 })
  return layer
}

// Over and over along the horizon, and never an end
export const COILS = { w: 1536, h: 54, step: 512 }
function coils(phase: 1 | 2) {
  const { w, h, step } = COILS
  const layer = new Layer(w, h)
  const hide = phase === 1 ? spread(5, '#33395f', '#4c5276', '#6f6f8a', '#a08c88') : spread(5, '#16294a', '#24405e', '#3a5c76', '#5b8492')
  const arches: [number, number, number][] = [[30, 40, 30], [118, 30, 22], [196, 52, 38], [310, 34, 24], [388, 44, 32], [466, 26, 18]]
  for (const side of [0, step, step * 2]) for (const [x, wide, tall] of arches) {
    const path = curve([[x + side, h + 6], [x + side + wide * 0.14, h - tall * 0.7], [x + side + wide / 2, h - tall], [x + side + wide * 0.86, h - tall * 0.7], [x + side + wide, h + 6]] as Point[], 14)
    const thick = tall * 0.3
    path.forEach(([px, py], i) => { if (i % 3 === 0) layer.line([[px, py], [px + (px - x - side - wide / 2) * 0.16, py - thick * 0.95]], hide[0]!) })
    layer.line(path, hide[1]!, thick)
    layer.line(path.map(([px, py]): Point => [px - thick * 0.1, py - thick * 0.16]), hide[2]!, thick * 0.6)
    layer.line(path.map(([px, py]): Point => [px - thick * 0.16, py - thick * 0.3]), hide[3]!, Math.max(1, thick * 0.2))
    if (tall > 28) vane(layer, x + side + wide * 0.4, h - tall - thick * 0.4, 9, 1, FARS_COPPER)
  }
  return layer
}

// Goes on below the poster, and is the color of `floor` in scene.ts where it ends
export const GROUND = { w: W, h: 560 }
const FLOOR = { 1: '#1b1c3c', 2: '#0d1630', 3: '#26345f' }
function plateau(mood: Mood, phase: 1 | 2 | 3, above: () => Layer) {
  const layer = new Layer(GROUND.w, GROUND.h)
  const back = above()
  const shine = hex(mood.shine)
  columns(layer, {
    stone: spread(9, ...mood.stone), edge: mix(hex(mood.stone[0]!), INK, 0.5), light: shine, pools: mood.pools, from: HORIZON - 2, eye: 112,
    water: (x, y) => {
      const seen = back.color(x + Math.round((noise(x / 16, y / 3, 4) - 0.5) * 4), Math.round(HORIZON - 4 - (y - HORIZON) * (phase === 3 ? 0.62 : 0.9)))
      return noise(x / 12, y * 1.4, 19) > 0.8 ? mix(seen, shine, 0.6) : mix(seen, hex(mood.stone[1]!), 0.16)
    },
  })
  haze(hex(mood.mist), (_x, y) => Math.max(0, 0.42 - (y - HORIZON) / 40), true)(layer)
  pebbles(layer, 60, HORIZON + 14, tones(...mood.stone.slice(0, 4)), 'grit', (x) => Math.abs(x - 256) > 30, 0.6)
  haze(hex(FLOOR[phase]), (_x, y) => Math.min(1, Math.max(0, (y - 380) / (GROUND.h - 390))), true)(layer)
  return layer
}

export const SIDE = { w: 150, h: 288 }
const POLE = tones('#2a1a30', '#5f3136', '#9a5238', '#d0803f', '#ffc27a')
// Close enough to hear them hum
function nearSide(left: boolean, mood: Mood) {
  const { w, h } = SIDE
  const layer = new Layer(w, h)
  const at = (x: number, y: number): Point => [left ? x : w - 1 - x, y]
  const stone = spread(6, '#070918', '#10132c', '#1b1f42', '#2b3158', '#48507c')
  const columnsUp = left ? [[-6, 214, 30], [22, 244, 26], [44, 268, 22]] : [[-8, 196, 34], [24, 236, 28], [50, 262, 24], [70, 280, 18]]
  if (left) {
    const [px] = at(26, 0)
    layer.line([[px - 6, 288], [px + 4, 18]], POLE[1]!, 6)
    layer.line([[px - 8, 288], [px + 2, 18]], POLE[3]!, 1.6)
    for (const y of [60, 128, 200]) layer.fill(px - 5, y, px + 6, y + 3, POLE[2]!)
    layer.ellipse(px + 4, 14, 7, 7, POLE[2]!)
    layer.ellipse(px + 2, 12, 3, 3, POLE[4]!)
    // Everything that has ever been hung on it
    layer.line([[px - 20, 44], [px + 38, 38]], POLE[2]!, 3)
    layer.poly([[px - 32, 45], [px - 14, 36], [px - 15, 53]], POLE[3]!)
    layer.poly([[px + 30, 39], [px + 48, 28], [px + 50, 48]], POLE[2]!)
    rope(layer, [px + 3, 62], [w + 10, 6], 26, stone[4]!, 1)
  } else {
    const [px] = at(30, 0)
    post(layer, px, 96, 288, tones('#1c1530', '#33264a', '#523c5e', '#7a5a70'), 7)
    layer.line([[px - 26, 104], [px + 18, 100]], POLE[1]!, 4)
    layer.line([[px - 26, 103], [px + 18, 99]], POLE[3]!, 1)
    for (const x of [-22, -8, 10]) {
      layer.line([[px + x, 104], [px + x, 118]], stone[4]!)
      layer.poly([[px + x - 5, 130], [px + x - 3, 118], [px + x + 3, 118], [px + x + 5, 130]], POLE[2]!)
      layer.fill(px + x - 5, 129, px + x + 5, 130, POLE[4]!)
    }
    rope(layer, [px - 26, 104], [-10, 40], 20, stone[4]!, 1)
  }
  layer.each((color, x, y) => (noise(x / 4, y / 6, 7) > 0.76 && color[0] > 110 ? mix(color, VERDIGRIS, 0.6) : undefined))
  const rocks = new Layer(w, h)
  for (const [i, [x, top, wide]] of (columnsUp as [number, number, number][]).entries()) {
    const [cx] = at(x + wide / 2 - 8, 0)
    const half = wide / 2
    rock(rocks, [[cx - half, top + 5], [cx - half * 0.5, top], [cx + half * 0.6, top + 1], [cx + half, top + 6], [cx + half, h + 4], [cx - half, h + 4]], stone, { seed: i + (left ? 3 : 13), grain: 7, tall: 5, cap: 0.05, crack: 0.02 })
    rocks.line([[cx - half * 0.34, top + 7], [cx - half * 0.34, h]], stone[1]!)
    rocks.line([[cx + half * 0.42, top + 7], [cx + half * 0.42, h]], stone[0]!)
  }
  rocks.rim(hex(mood.shine), stone[0]!, 0.3)
  layer.stamp(rocks)
  const [tx] = at(34, 0)
  tuft(layer, tx, left ? 244 : 236, 14, spread(5, '#16213a', '#2f4a4c', '#6a8a62'), 'side', left ? 4 : -4)
  return layer
}

// The tallest one, exactly where the end finds it
export const TALLEST = { w: 120, h: 268, x: 0, feet: 236 }
function tallest(mist: string, amount: number): Canvas {
  const k = new Rig()
  basalt(k, ROCK)
  const image = render(k, { view: viewFrom(), zoom: 30, centerX: 0, baseline: TALLEST.feet, width: TALLEST.w, height: TALLEST.h, swift: true, lamps: [MOON] })
  const layer = new Layer(TALLEST.w, TALLEST.h)
  layer.paste(image, 0, 0)
  haze(hex(mist), amount)(layer)
  return layer
}

// What it comes out of, and hides where it ends
export const BANK = { w: 520, h: 84 }
const BANKS = { 1: ['#3a4164', '#4f587c', '#69728f', '#868da6', '#a5a8b8', '#cfc3b4'], 2: ['#121b38', '#1d2c4c', '#2c4362', '#40607a', '#5f8492'], 3: ['#4a66a0', '#6c8cc0', '#94b4da', '#c0d8ec', '#f0f9ff'] }
function bank(phase: 1 | 2 | 3) {
  const layer = new Layer(BANK.w, BANK.h)
  const low = phase === 2 ? 14 : 0
  const settled = (ball: Ball) => { const out = Math.abs(ball.x + 30 - BANK.w / 2) / (BANK.w / 2); return { ...ball, x: ball.x + 30, y: ball.y + low + out ** 3 * 26, r: ball.r * (1 - out * 0.35) } }
  const inks = spread(9, ...BANKS[phase]).reverse()
  bellies(layer, heap('bank back', 17, BANK.w - 60, [24, 36], [14, 24]).map(settled), inks.slice(2), 6)
  bellies(layer, [...heap('bank', 20, BANK.w - 60, [44, 56], [14, 24]), ...heap('bank low', 26, BANK.w - 60, [62, 72], [6, 13])].map(settled), inks, 7)
  return layer
}

// Hangs before it, one tile after the other
export const LID = { w: 512, h: 176 }
function lowLid() {
  const layer = new Layer(LID.w, LID.h)
  layer.fill(0, 0, LID.w - 1, 96, hex(DARK.clouds[1]!))
  const inks = spread(10, ...DARK.clouds)
  bellies(layer, heap('lid tile top', 17, LID.w, [30, 78], [34, 50]), inks.slice(0, 7), 11, LID.w)
  bellies(layer, heap('lid tile', 24, LID.w, [92, 126], [18, 34]), inks, 12, LID.w)
  bellies(layer, heap('lid rags', 26, LID.w, [128, 152], [6, 13]), inks.slice(2), 13, LID.w)
  return layer
}

const skies = { 1: lowering, 2: lid, 3: hollow }
const moodOf = { 1: SULPHUR, 2: DARK, 3: HOLLOW }
const cached = <T>(make: () => T) => { let kept: T | undefined; return () => (kept ??= make()) }
const above = Object.fromEntries(([1, 2, 3] as const).map((phase) => [phase, cached(() => { const layer = new Layer(W, H); layer.stamp(skies[phase]()); layer.stamp(distance(phase)); return layer })])) as Record<1 | 2 | 3, () => Layer>
const each = (name: string, paint: (phase: 1 | 2 | 3) => Canvas) => Object.fromEntries(([1, 2, 3] as const).map((phase) => [`${name}${phase}`, () => paint(phase)]))

export const ARENA_PICTURES: Record<string, () => Canvas> = {
  ...each('sky', (phase) => skies[phase]()),
  ...each('far', distance),
  ...each('ground', (phase) => plateau(moodOf[phase], phase, above[phase])),
  ...each('bank', bank),
  tallest1: () => tallest('#6d6478', 0.52), tallest2: () => tallest('#1b3048', 0.62), tallest3: () => tallest('#7fa8cc', 0.5),
  coils1: () => coils(1), coils2: () => coils(2),
  pupil, lid: lowLid,
  'near-left': () => nearSide(true, SULPHUR), 'near-right': () => nearSide(false, SULPHUR),
}
