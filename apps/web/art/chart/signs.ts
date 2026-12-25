import { hex, type RGB } from '../kit/color.ts'
import { noise, spot } from '../scenes/kit/chance.ts'
import { mix, pick, type Ramp, spread } from '../scenes/kit/color.ts'
import { bell } from '../scenes/kit/landmarks.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { CORAL, GOLD, paint, type Pieces } from './kit.ts'

const DARK = hex('#171430')
const TURN = Math.PI * 2

const GLYPHS = {
  battle: ['x.....x', '.x...x.', '..x.x..', '...x...', '..x.x..', 'xx...xx', 'xx...xx'],
  rival: ['.x.....', '.xxxx..', '.xxxxxx', '.xxxx..', '.x.....', '.x.....', 'xxx....'],
  elite: ['x.....x', 'xx...xx', 'xxxxxxx', 'x..x..x', 'xxxxxxx', '.xxxxx.', '..x.x..'],
  event: ['.xxxxx.', 'xx...xx', '.....xx', '...xxx.', '...x...', '.......', '...x...'],
  camp: ['...x...', '..xxx..', '..xxx..', '.xx.xx.', '.xx.xx.', 'xx...xx', 'xx...xx'],
  hidden: ['.xxx...', 'xx.xx..', 'xx.xx..', '.xxx...', '..x....', '..xxx..', '..xx...'],
  warden: ['.......', 'x..x..x', 'xx.x.xx', 'xxxxxxx', 'xxxxxxx', '.......', 'xxxxxxx'],
  lamp: ['..xxx..', '..x.x..', '.xxxxx.', '.x.x.x.', '.xxxxx.', '.x.x.x.', '.xxxxx.'],
  spring: ['...x...', '..xxx..', '..xxx..', '.xxxxx.', 'xxxx.xx', 'xxxx.xx', '.xxxxx.'],
  vane: ['....x..', '....xx.', 'xxxxxxx', '....xx.', '....x..', '...x...', '..xxx..'],
  seal: ['..xxx..', '.x...x.', 'x..x..x', 'x.xxx.x', 'x..x..x', '.x...x.', '..xxx..'],
  unknown: ['..xxx..', '.x...x.', '.....x.', '...xx..', '...x...', '.......', '...x...'],
}
export const TOKEN = { size: 15, kinds: Object.keys(GLYPHS), states: ['far', 'open', 'cleared', 'blocked'] }
const FACES: { face: Ramp; mark: RGB }[] = [
  { face: spread(4, '#4a4668', '#77739a', '#aaa6c4'), mark: hex('#f0ecff') },
  { face: spread(4, '#b4702c', '#f0b445', '#fff0b4'), mark: hex('#4a2418') },
  { face: spread(4, '#1d6a63', '#38a08a', '#a5e6c0'), mark: hex('#f6fff0') },
  { face: spread(4, '#5a1a2c', '#96303a', '#d86a58'), mark: hex('#ffe3d6') },
]
// One row for each state, one column for each kind
const tokens = () => paint(TOKEN.size * TOKEN.kinds.length, TOKEN.size * FACES.length, (layer) => FACES.forEach(({ face, mark }, row) => Object.values(GLYPHS).forEach((glyph, column) => {
  const [cx, cy] = [column * TOKEN.size + 7, row * TOKEN.size + 7]
  layer.ellipse(cx, cy, 7.3, 7.3, DARK)
  layer.ellipse(cx, cy, 6.3, 6.3, (x, y) => (Math.hypot(x - cx, y - cy) > 5 ? face[x + y < cx + cy ? 3 : 0]! : face[x - cx + y - cy > 3 ? 1 : 2]!))
  glyph.forEach((line, y) => [...line].forEach((dot, x) => { if (dot === 'x') layer.dot(cx - 3 + x, cy - 3 + y, mark) }))
})))

const ground = (width: number, height: number, frames: number, draw: (reach: number, angle: number, frame: number) => [RGB, number] | undefined) => () => paint(width * frames, height, (layer) => {
  for (let frame = 0; frame < frames; frame++) for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const [dx, dy] = [(x - (width - 1) / 2) / (width / 2), (y - (height - 1) / 2) / (height / 2)]
    const found = draw(Math.hypot(dx, dy), Math.atan2(dy, dx), frame)
    if (found) layer.set(frame * width + x, y, found[0], found[1])
  }
})
// Light on the ground where you can go, breathing out in four steps
const beckon = ground(48, 22, 4, (reach, _angle, frame) => {
  const at = 0.5 + frame * 0.13
  return Math.abs(reach - at) < 0.085 ? [frame > 2 ? GOLD[3]! : GOLD[4]!, [255, 230, 170, 90][frame]!] : undefined
})
const here = ground(56, 26, 1, (reach) => (reach > 0.97 ? undefined : reach > 0.86 ? [GOLD[4]!, 255] : reach > 0.8 ? [GOLD[1]!, 200] : [hex('#fff0b4'), 46]))
const chosen = ground(62, 30, 1, (reach, angle) => {
  if (reach > 0.99 || reach < 0.85) return undefined
  const part = ((angle / TURN) * 8 + 8.25) % 1
  return part < 0.64 ? [reach > 0.93 ? DARK : hex('#fffaf0'), 255] : undefined
})

const FOG = spread(4, '#7fa3a0', '#a9c4bd', '#d3e3da', '#f2f9f0')
const bank = (seed: number) => () => paint(68, 44, (layer) => layer.fill(0, 0, 67, 43, (x, y) => {
  const lumps = [[20, 26, 17, 12], [40, 20, 18, 14], [52, 29, 14, 10], [31, 31, 22, 10]] as const
  const body = Math.max(...lumps.map(([cx, cy, rx, ry]) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry)))
  const thick = body + (noise(x / 7, y / 4, seed) - 0.5) * 0.5 + (noise(x / 3, y / 2, seed + 2) - 0.5) * 0.16
  if (thick < 0.02) return undefined
  layer.set(x, y, pick(FOG, 0.3 + thick * 0.9 - (y - 12) / 60), thick < 0.1 ? 120 : thick < 0.2 ? 190 : 238)
  return undefined
}))

const SKY = { width: 52, height: 58, frames: 4 }
type Weather = (layer: Layer, left: number, frame: number) => void
const overcast = (layer: Layer, left: number, ramp: Ramp) => {
  const cloud = new Layer(layer.width, layer.height)
  for (const [x, y, rx, ry] of [[14, 11, 11, 7], [26, 8, 12, 8], [38, 12, 11, 7], [26, 14, 20, 5]] as const) cloud.ellipse(left + x, y, rx, ry, (px, py) => pick(ramp, 0.94 - (py - y + ry) / (ry * 2.6) - (px - left) / 260))
  cloud.outline(DARK)
  layer.stamp(cloud)
}
const weathers: Record<string, Weather> = {
  springTide: (layer, left, frame) => {
    overcast(layer, left, spread(5, '#33608c', '#5b9ab8', '#c3e6e6'))
    for (let i = 0; i < 13; i++) {
      const y = 20 + ((spot(i, 1, 2) * 34 + frame * 8.5) % 34)
      const x = left + 7 + ((i * 11) % 39)
      layer.line([[x, y], [x - 1, y + 3]], hex(i % 3 ? '#7fd0ea' : '#e6fbff'))
    }
  },
  thunderhead: (layer, left, frame) => {
    overcast(layer, left, spread(5, '#2a2850', '#514c86', '#8f8cc0'))
    if (frame % 2 === 0) layer.line([[left + (frame ? 34 : 20), 18], [left + (frame ? 29 : 15), 28], [left + (frame ? 34 : 21), 28], [left + (frame ? 28 : 14), 41]], hex(frame ? '#ffd23f' : '#fff6c4'), 2)
  },
  kilnHeat: (layer, left, frame) => {
    for (let i = 0; i < 5; i++) for (let y = 14; y < 52; y++) {
      const x = left + 7 + i * 9 + Math.sin(y / 4 + i * 1.7 + (frame / 4) * TURN) * 2.4
      const share = Math.sin(((y - 14) / 38) * Math.PI)
      if (share > 0.3 && (y + i * 3 + frame * 2) % 9 < 7) layer.set(Math.round(x), y, hex(i % 2 ? '#ff9a4a' : '#ffd879'), Math.round(share * 225))
    }
  },
  overgrowth: (layer, left, frame) => {
    for (let i = 0; i < 15; i++) {
      const rise = (spot(i, 4, 2) * 44 + frame * 11) % 44
      const x = left + 5 + ((i * 13) % 42) + Math.sin(rise / 6 + i) * 2
      if (i % 4 === 0) layer.sprite(['.g', 'Gg', 'G.'], { g: hex('#c5ec84'), G: hex('#5fae5a') }, x, 52 - rise)
      else layer.rect(x, 52 - rise, i % 3 ? 1 : 2, i % 3 ? 1 : 2, hex(i % 2 ? '#d8ff9c' : '#8fd36a'))
    }
  },
  longDusk: (layer, left, frame) => {
    for (let y = 6; y < 56; y++) for (let x = 2; x < 50; x++) {
      const reach = Math.hypot((x - 26) / 24, (y - 31) / 25)
      if (reach < 1 && (x + y * 3) % 4 > (reach > 0.7 ? 2 : reach > 0.4 ? 1 : 0)) layer.set(left + x, y, hex('#3b2a72'), 108)
    }
    for (let i = 0; i < 9; i++) if ((i + frame) % 4) layer.dot(left + 7 + ((i * 17) % 38), 11 + ((i * 23) % 38), hex(i % 2 ? '#fff2c2' : '#d9c4ff'))
    layer.ellipse(left + 41, 12, 5, 5, hex('#fff2c2'))
    layer.ellipse(left + 43, 11, 4.4, 4.4, hex('#5a4790'))
  },
}
const weather = (draw: Weather) => () => paint(SKY.width * SKY.frames, SKY.height, (layer) => { for (let frame = 0; frame < SKY.frames; frame++) draw(layer, frame * SKY.width, frame) })

const BRASS = spread(6, '#5a3524', '#a86c33', '#eab04f', '#fff0b4')
// Struck, it swings through four frames
const swinging = () => paint(40 * 4, 44, (layer) => [0, -1, 0, 1].forEach((side, frame) => {
  const left = frame * 40
  const body = new Layer(40, 44)
  bell(body, 20, 8, 27, BRASS)
  body.outline(DARK)
  for (let y = 0; y < 44; y++) for (let x = 0; x < 40; x++) {
    const swung = x + Math.round((side * (y - 6)) / 5)
    if (body.has(x, y) && swung >= 0 && swung < 40) layer.dot(left + swung, y, body.color(x, y))
  }
  layer.rect(left + 7, 3, 27, 4, BRASS[1]!)
  layer.rect(left + 7, 3, 27, 1, BRASS[4]!)
  layer.rect(left + 7, 7, 27, 1, DARK)
}))
const lampion = (lit: boolean) => () => paint(17, 26, (layer) => {
  const glass = lit ? spread(4, '#ff9d3c', '#ffd879', '#fffbe6') : spread(4, '#1d2540', '#34405f', '#5a6a8a')
  layer.line([[8, 0], [8, 4]], BRASS[2]!)
  layer.poly([[2, 8], [8, 3], [14, 8]], BRASS[3]!)
  layer.rect(3, 9, 11, 12, (x, y) => pick(glass, 0.95 - Math.hypot(x - 8, y - 15) / 8.5))
  if (lit) layer.sprite(['.w.', 'www', 'www', '.w.'], { w: hex('#ffffff') }, 7, 13)
  for (const x of [2, 8, 14]) layer.rect(x, 8, 1, 14, x === 8 && lit ? glass[1]! : BRASS[2]!)
  layer.rect(1, 21, 15, 3, BRASS[2]!)
  layer.rect(1, 21, 15, 1, BRASS[4]!)
  layer.outline(DARK)
})
const TUBE = { width: 19, height: 50 }
const thermometer = () => paint(TUBE.width, TUBE.height, (layer) => {
  layer.rect(6, 1, 7, 39, hex('#dfeaf0'))
  layer.ellipse(9, 42, 7, 6.6, hex('#dfeaf0'))
  layer.rect(8, 3, 3, 37, DARK)
  layer.ellipse(9, 42, 5, 4.8, (x, y) => pick(CORAL, 0.9 - (x + y - 45) / 12))
  layer.rect(8, 37, 3, 3, CORAL[1]!)
  for (let i = 0; i <= 6; i++) layer.rect(i % 3 ? 13 : 12, 5 + i * 5, i % 3 ? 3 : 5, 1, BRASS[4]!)
  layer.outline(DARK)
})
const DIAL = 45
const dial = () => paint(DIAL * 5, DIAL, (layer) => {
  for (let frame = 0; frame < 5; frame++) {
    const [cx, cy] = [frame * DIAL + 22, 22]
    layer.ellipse(cx, cy, 21.4, 21.4, DARK)
    layer.ellipse(cx, cy, 20.4, 20.4, (x, y) => pick(BRASS, 0.86 - (x - cx + y - cy) / 62))
    layer.ellipse(cx, cy, 16.6, 16.6, DARK)
    layer.ellipse(cx, cy, 15.6, 15.6, (x, y) => mix(hex('#27336a'), hex('#4b62a8'), Math.max(0, 1 - Math.hypot(x - cx + 5, y - cy + 5) / 22)))
    layer.sprite(['xxx', 'x..', 'xx.', 'x..', 'xxx'], { x: DARK }, cx + 17, cy - 2)
    layer.sprite(['x.x', 'x.x', 'xxx', 'xxx', 'x.x'], { x: DARK }, cx - 19, cy - 2)
    // From west over north to east
    const angle = Math.PI * (1 + frame / 4)
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const at = (along: number, off: number): [number, number] => [cx + cos * along - sin * off, cy + sin * along + cos * off]
    layer.line([at(-10, 0), at(8, 0)], GOLD[2]!, 3)
    layer.poly([at(14, 0), at(5, -6), at(5, 6)], GOLD[4]!)
    layer.poly([at(14, 0), at(5, 0), at(5, 6)], GOLD[3]!)
    layer.poly([at(-13, -5), at(-7, 0), at(-13, 5), at(-9, 0)], GOLD[3]!)
    layer.ellipse(cx, cy, 2.2, 2.2, GOLD[4]!)
  }
})
const drop = (full: boolean) => () => paint(17, 23, (layer) => {
  const inks = full ? spread(5, '#1d5a9c', '#4fb8dc', '#c9f8f4') : spread(5, '#1a2244', '#2a3560', '#40507e')
  layer.fill(0, 0, 16, 22, (x, y) => {
    const half = y < 13 ? ((y - 1) / 12) ** 1.3 * 6.4 : Math.sqrt(Math.max(0, 1 - ((y - 13.5) / 7) ** 2)) * 6.6
    return y > 0 && Math.abs(x - 8) <= half ? pick(inks, 0.8 - (x - 3 + y - 6) / 26) : undefined
  })
  if (full) layer.rect(5, 12, 2, 4, hex('#ffffff'))
  layer.outline(full ? DARK : hex('#6d7aa8'))
})

// Hung on bridges that need one wind
const windTag = (east: boolean, holds: boolean) => () => paint(21, 15, (layer) => {
  const cloth = holds ? spread(4, '#1d6a63', '#38a08a', '#c5f2d0') : spread(4, '#5a1a2c', '#96303a', '#e08a72')
  const at = (x: number) => (east ? x : 20 - x)
  for (let x = 0; x < 20; x++) for (let y = 1; y < 14; y++) if (x < 14 || Math.abs(y - 7) < 20 - x) layer.dot(at(x + 1), y, pick(cloth, y < 3 ? 0.8 : y > 11 ? 0.2 : 0.42))
  for (let x = 4; x < 14; x++) layer.dot(at(x), 7, hex('#fff9e8'))
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) layer.dot(at(13 - i), 7 + side * i, hex('#fff9e8'))
  layer.outline(DARK)
})

const life: Record<string, () => Layer> = {
  gull: () => paint(11 * 2, 7, (layer) => {
    const inks = { b: hex('#fffaf0'), t: hex('#8f9db4'), o: hex('#f2a24a') }
    layer.sprite(['b.........b', 'tb.......bt', '.tbb...bbt.', '..tbbbbbt..', '....bbo....'], inks, 0, 0)
    layer.sprite(['...........', '....bbo....', '..bbbbbbb..', '.btt...ttb.', 'bt.......tb', 't.........t'], inks, 11, 0)
  }),
  firefly: () => paint(5 * 4, 5, (layer) => [0, 1, 2, 1].forEach((size, i) => {
    const x = i * 5 + 2
    if (size > 1) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) layer.set(x + dx, 2 + dy, hex('#ffe680'), 170)
    if (size) layer.dot(x, 2, hex('#fffbe0'))
  })),
  ember: () => paint(3 * 2, 3, (layer) => {
    layer.rect(0, 0, 2, 2, hex('#ffb53f'))
    layer.rect(3, 1, 1, 1, hex('#ff7a2c'))
  }),
  puff: () => paint(46, 15, (layer) => layer.fill(0, 0, 45, 14, (x, y) => {
    const body = Math.max(...[[13, 9, 12, 5], [25, 7, 12, 7], [35, 10, 10, 4]].map(([cx, cy, rx, ry]) => 1 - Math.hypot((x - cx!) / rx!, (y - cy!) / ry!)))
    return body > 0 ? pick(spread(4, '#b9c4ea', '#e6e8f6', '#fffdf8'), 0.35 + body * 0.8 - (y - 5) / 26) : undefined
  })),
  gleam: () => paint(7 * 4, 7, (layer) => [0, 1, 3, 1].forEach((reach, i) => {
    for (let d = -reach; d <= reach; d++) for (const [x, y] of [[i * 7 + 3 + d, 3], [i * 7 + 3, 3 + d]] as const) layer.set(x, y, hex('#e6fbff'), Math.abs(d) > 1 ? 130 : 230)
  })),
}

export const SIGNS: Pieces = {
  tokens, beckon, here, chosen, 'wind-east': windTag(true, true), 'wind-west': windTag(false, true), 'wind-east-off': windTag(true, false), 'wind-west-off': windTag(false, false), 'fog-a': bank(4), 'fog-b': bank(19),
  ...Object.fromEntries(Object.entries(weathers).map(([id, draw]) => [`weather-${id}`, weather(draw)])),
  ...Object.fromEntries(Object.entries(life).map(([name, draw]) => [`life-${name}`, draw])),
  'tool-bell': swinging, 'tool-lamp-on': lampion(true), 'tool-lamp-off': lampion(false), 'tool-heat': thermometer, 'tool-wind': dial, 'tool-drop-on': drop(true), 'tool-drop-off': drop(false),
}
