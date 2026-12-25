import { hex, type RGB } from '../../kit/color.ts'
import { mix, pick, spread, tones } from '../kit/color.ts'
import { noise } from '../kit/chance.ts'
import type { Layer } from '../kit/layer.ts'
import { saveImage } from '../title/sheet.ts'

const LEATHER = spread(7, '#1d1226', '#33202f', '#4c2f36', '#69423c', '#875a46', '#a87a58')
const STITCH = hex('#e2c38a')
const EDGE = hex('#160e20')
const BRASS = tones('#5a3512', '#9a621c', '#e09a34', '#ffd37a', '#fff2c0')
const WELL = tones('#120c1e', '#1c1430', '#271d40')

// Slices: 12 at the top, 14 at the sides, 13 at the foot
function belt(layer: Layer) {
  const { width: W, height: H } = layer
  layer.fill(0, 0, W - 1, H - 1, (x, y) => {
    const corner = Math.min(x, W - 1 - x) + Math.min(y, H - 1 - y) < 2
    if (corner) return undefined
    if (x === 0 || y === 0 || x === W - 1 || y >= H - 2) return EDGE
    if (y === 1) return LEATHER[5]
    if (y === 2) return LEATHER[4]
    if (y === H - 3) return LEATHER[1]
    // The middle repeats every 20 pixels
    return pick(LEATHER, 0.42 + (noise((x % 20) / 3, y / 1.6, 4) - 0.5) * 0.16 - (y / H) * 0.12)
  })
  for (let x = 4; x < W - 4; x += 5) for (const y of [4, H - 6]) {
    layer.rect(x, y, 3, 1, STITCH)
    layer.rect(x, y + 1, 3, 1, LEATHER[1]!)
  }
  for (const x of [7, W - 8]) for (const y of [9, H - 10]) {
    layer.ellipse(x, y, 2, 2, BRASS[1]!)
    layer.dot(x, y, BRASS[3]!)
    layer.dot(x - 1, y - 1, BRASS[4]!)
  }
}

// A dark pocket with a leather lip
function pocket(layer: Layer, lit: boolean) {
  const { width: W, height: H } = layer
  const lip = lit ? BRASS.slice(1) : LEATHER.slice(2)
  layer.fill(0, 0, W - 1, H - 1, (x, y) => {
    const [side, foot] = [Math.min(x, W - 1 - x), H - 1 - y]
    if (Math.min(side + y, side + foot) < 2) return undefined
    if (side === 0 || y === 0 || foot === 0) return EDGE
    if (side === 1 || y === 1 || foot === 1) return lip[y === 1 ? 3 : foot === 1 ? 0 : 1]
    if (y === 2) return WELL[0]
    return WELL[1]
  })
}

const [LAMP_W, LAMP_H] = [13, 19]
const PAPER: RGB[][] = [
  tones('#1c2440', '#28345a', '#36456e'),
  tones('#3a2c4c', '#6a4350', '#8a5c58'),
  tones('#8a4c34', '#cd7a3c', '#eeb05c'),
  tones('#d98a34', '#ffc95c', '#fff3b8'),
]
// Shades from dark to alight, the last lantern wears a star
function lamp(layer: Layer, left: number, state: number, star: boolean) {
  const paper = PAPER[state]!
  const metal = star ? BRASS : tones('#251c38', '#3d3150', '#5b4b66', '#7d6c80')
  const mid = left + 6
  layer.rect(mid, 0, 1, 3, STITCH)
  layer.rect(mid - 2, 3, 5, 1, metal[2]!)
  layer.rect(mid - 3, 4, 7, 1, metal[1]!)
  layer.fill(mid - 5, 5, mid + 5, 14, (x, y) => {
    const reach = [3, 4, 5, 5, 5, 5, 5, 5, 4, 3][y - 5]!
    const across = Math.abs(x - mid)
    if (across > reach) return undefined
    if (across === reach || y === 5 || y === 14) return mix(paper[0]!, EDGE, 0.35)
    const light = 1 - Math.hypot((x - mid) / 5, (y - 10) / 5)
    return pick(paper, light * 1.5 + ((x - mid) % 2 === 0 ? 0 : -0.12))
  })
  layer.rect(mid - 3, 15, 7, 1, metal[1]!)
  layer.rect(mid, 16, 1, 3, star ? BRASS[3]! : STITCH)
  if (!star) return
  layer.rect(mid - 1, 9, 3, 1, state > 1 ? BRASS[0]! : BRASS[3]!)
  layer.rect(mid, 8, 1, 3, state > 1 ? BRASS[0]! : BRASS[3]!)
}

export function drawBelt() {
  saveImage('glade/belt', 68, 34, belt)
  saveImage('glade/pocket', 16, 18, (layer) => pocket(layer, false))
  saveImage('glade/pocket-lit', 16, 18, (layer) => pocket(layer, true))
  saveImage('glade/lamps', LAMP_W * 8, LAMP_H, (layer) => {
    for (let i = 0; i < 8; i++) lamp(layer, i * LAMP_W, i % 4, i > 3)
  })
}
