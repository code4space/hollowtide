import path from 'node:path'
import { decode } from '../book/decode.ts'
import { hex, type RGB } from '../kit/color.ts'
import { noise } from '../scenes/kit/chance.ts'
import { bayer, mix } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'

const PUBLIC = path.join(import.meta.dirname, '../../public')
const PAPER = hex('#f8eed6')
const INK = hex('#3a2430')
const SIZE = { width: 232, height: 140 }

const light = ([r, g, b]: RGB) => (r * 0.3 + g * 0.59 + b * 0.11) / 255

interface Plate { scene: string; left: number; top: number; warden?: string; tent?: readonly [number, number] }

export const PLATES: Record<string, Plate> = {
  'story-drybell-camp': { scene: 'drybell', left: 20, top: 46, tent: [150, 116] },
  'story-drybell-road': { scene: 'drybell', left: 134, top: 6 },
  'story-drybell-warden': { scene: 'drybell', left: 190, top: 40, warden: 'tollgrim' },
  'story-lanternmire-camp': { scene: 'lanternmire', left: 6, top: 60, tent: [156, 118] },
  'story-lanternmire-warden': { scene: 'lanternmire', left: 214, top: 50, warden: 'murkmother' },
  'story-kiln-camp': { scene: 'kiln', left: 10, top: 34, tent: [62, 120] },
  'story-kiln-warden': { scene: 'kiln', left: 200, top: 46, warden: 'slagmaw' },
  'story-vane-camp': { scene: 'vane', left: 4, top: 30, tent: [60, 122] },
  'story-vane-warden': { scene: 'vane', left: 220, top: 44, warden: 'vanegloria' },
  'story-stillwater-camp': { scene: 'stillwater', left: 0, top: 40, tent: [66, 122] },
  'story-stillwater-road': { scene: 'stillwater', left: 128, top: 4 },
  'story-stillwater-warden': { scene: 'stillwater', left: 236, top: 46, warden: 'thalassar' },
}

const CLOTH = { l: hex('#e9d7a4'), m: hex('#c98f55'), d: hex('#6d3f34'), k: hex('#2c1a26'), f: hex('#ffd35c'), r: hex('#c8452f') }
function tent(layer: Layer, x: number, base: number) {
  layer.poly([[x - 26, base], [x, base - 34], [x + 26, base]], CLOTH.l)
  layer.poly([[x + 2, base], [x, base - 34], [x + 26, base]], CLOTH.m)
  layer.poly([[x - 7, base], [x, base - 26], [x + 7, base]], CLOTH.k)
  layer.line([[x - 30, base], [x, base - 36], [x + 30, base]], CLOTH.d)
  layer.line([[x, base - 36], [x, base - 44]], CLOTH.d)
  layer.poly([[x + 1, base - 44], [x + 12, base - 41], [x + 1, base - 37]], CLOTH.r)
  layer.poly([[x + 38, base], [x + 43, base - 13], [x + 48, base]], CLOTH.r)
  layer.poly([[x + 40, base], [x + 43, base - 8], [x + 46, base]], CLOTH.f)
  layer.line([[x + 35, base], [x + 51, base]], CLOTH.d, 2)
}

function motif({ scene, left, top, warden, tent: camp }: Plate) {
  const art = new Layer(SIZE.width, SIZE.height)
  art.paste(decode(path.join(PUBLIC, `scenes/battle/${scene}.png`)), -left, -top)
  if (camp) tent(art, ...camp)
  if (warden) {
    const sheet = decode(path.join(PUBLIC, `creatures/${warden}/sheet.png`))
    const [x, base] = [66, 32]
    for (let sy = 0; sy < 96; sy++) for (let sx = 0; sx < 96; sx++) {
      if (sheet.has(sx, sy)) art.set(x + sx, base + sy, sheet.color(sx, sy))
    }
  }
  return art
}

// Ink over washes, frayed at the edges
export function sketch(plate: Plate): Layer {
  const art = motif(plate)
  const page = new Layer(SIZE.width, SIZE.height)
  const tone = (x: number, y: number) => light(art.color(x, y))
  art.each((color, x, y) => {
    const [right, bottom] = [SIZE.width - 1 - x, SIZE.height - 1 - y]
    const inside = Math.min(x, y, right, bottom) - 4 - noise(x / 14, y / 11, 4) * 11
    const step = Math.max(Math.abs(tone(x, y) - tone(x + 1, y)), Math.abs(tone(x, y) - tone(x, y + 1)))
    if (inside > -5 && step > 0.17 && tone(x, y) < 0.62) page.set(x, y, INK)
    else if (inside > 0 || (inside > -4 && bayer(x, y) < 0.4)) {
      const wash = 0.72 - Math.floor(tone(x, y) * 5) * 0.09 - (noise(x / 26, y / 18, 9) > 0.6 ? 0.1 : 0)
      page.set(x, y, mix(PAPER, color, wash))
    }
    return undefined
  })
  return page
}
