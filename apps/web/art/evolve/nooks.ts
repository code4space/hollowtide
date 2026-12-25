import { hex, type RGB } from '../kit/color.ts'
import { noise, random } from '../scenes/kit/chance.ts'
import { bayer, dither, mix, spread, type Ramp } from '../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../scenes/kit/layer.ts'

export const NOOK = 48
export const ELEMENTS = ['tide', 'ember', 'bloom', 'gale', 'stone', 'spark', 'frost', 'venom', 'gloom', 'lumen'] as const
export type Nook = (typeof ELEMENTS)[number]

interface Look { air: Ramp; halo: RGB; at?: Point; paint: (layer: Layer) => void }

const wave = (layer: Layer, y: number, height: number, length: number, shift: number, ink: RGB, crest: RGB) =>
  layer.fill(0, y - height, NOOK, NOOK, (x, py) => {
    const top = y - Math.abs(Math.sin(((x + shift) / length) * Math.PI)) * height
    return py < top ? undefined : py < top + 1.4 ? crest : ink
  })

const LOOKS: Record<Nook, Look> = {
  tide: {
    air: spread(6, '#ffe9c0', '#f3efcf', '#cdeedd', '#9fe0de', '#76cbdc', '#54b0d2'), halo: hex('#fffbe2'),
    paint(layer) {
      wave(layer, 37, 5, 15, 4, hex('#3d93c4'), hex('#eafff6'))
      wave(layer, 42, 4, 12, 0, hex('#2a75ad'), hex('#a8e6ea'))
      wave(layer, 47, 4, 16, 9, hex('#1d5a92'), hex('#6cbfd8'))
    },
  },
  ember: {
    air: spread(6, '#4a1a35', '#7a2438', '#b13a35', '#e0602f', '#ff9440', '#ffc868'), halo: hex('#ffe9a0'), at: [24, 30],
    paint(layer) {
      for (let i = 0; i < 9; i++) layer.fill(0, 40, NOOK, NOOK, (x, y) => (noise(x / 4, y / 4, 8) + (y - 40) / 14 > 0.72 ? hex('#3b1730') : undefined))
      const next = random('coals')
      for (let i = 0; i < 26; i++) layer.dot(next() * NOOK, 41 + next() * 7, [hex('#ff7a30'), hex('#ffd26a'), hex('#c03a2a')][i % 3]!)
      for (let i = 0; i < 12; i++) layer.dot(next() * NOOK, next() * 38, hex('#ffe08a'))
    },
  },
  bloom: {
    air: spread(6, '#3f8f63', '#62ad68', '#8fc976', '#bfe08c', '#e6f0aa', '#fbf8c8'), halo: hex('#fffde0'), at: [24, 20],
    paint(layer) {
      const leaf = (x: number, y: number, turn: number, long: number, ink: RGB, vein: RGB) => {
        const [dx, dy] = [Math.cos(turn), Math.sin(turn)]
        for (let s = 0; s <= long; s++) layer.line([[x + dx * s - dy * Math.sin((s / long) * Math.PI) * long * 0.3, y + dy * s + dx * Math.sin((s / long) * Math.PI) * long * 0.3], [x + dx * s + dy * Math.sin((s / long) * Math.PI) * long * 0.3, y + dy * s - dx * Math.sin((s / long) * Math.PI) * long * 0.3]], ink)
        layer.line([[x, y], [x + dx * long, y + dy * long]], vein)
      }
      leaf(-2, 50, -1.1, 20, hex('#1f6b52'), hex('#58ab62'))
      leaf(50, 50, -2.1, 20, hex('#23765a'), hex('#6cc070'))
      leaf(-3, 12, 0.5, 15, hex('#2d8258'), hex('#7fcf78'))
      leaf(51, 6, 2.5, 16, hex('#2d8258'), hex('#7fcf78'))
      for (const [x, y] of [[6, 30], [42, 27], [39, 7]] as const) layer.sprite(['.p.p.', 'pPpPp', '.pyp.', 'pPpPp', '.p.p.'], { p: hex('#ff9ab8'), P: hex('#ffd0dc'), y: hex('#ffe070') }, x - 2, y - 2)
    },
  },
  gale: {
    air: spread(6, '#4fa9bd', '#74c3cb', '#9fdad8', '#c6ece2', '#e6f7ea', '#fdfdf0'), halo: hex('#ffffff'),
    paint(layer) {
      for (const [y, long, start, ink] of [[9, 26, 2, '#ffffff'], [17, 18, 30, '#e9fbf4'], [31, 20, -4, '#ffffff'], [39, 24, 22, '#d6f3ee']] as const)
        layer.line(curve([[start, y + 2], [start + long * 0.5, y], [start + long, y - 1], [start + long + 4, y - 4], [start + long + 1, y - 6], [start + long - 2, y - 4]], 8), hex(ink), 1)
      wave(layer, 48, 5, 21, 6, hex('#e4f5ee'), hex('#ffffff'))
    },
  },
  stone: {
    air: spread(6, '#7d5a78', '#a47a80', '#cb9d86', '#e8bf93', '#f8dcae', '#fff2d0'), halo: hex('#fff6da'),
    paint(layer) {
      const cliff = (left: boolean, ink: Ramp) => layer.fill(0, 0, NOOK, NOOK, (x, y) => {
        const reach = 9 + noise(y / 8, 1, left ? 3 : 5) * 9 + Math.max(0, y - 34) * 0.9
        const from = left ? x : NOOK - 1 - x
        if (from > reach) return undefined
        const band = Math.floor((y + noise(x / 6, y / 9, 4) * 5) / 5)
        return ink[from > reach - 1.5 ? 3 : band % 3]!
      })
      cliff(true, spread(4, '#5f4560', '#765669', '#8d6a70', '#c0957f'))
      cliff(false, spread(4, '#4c3857', '#5f4560', '#765669', '#a27c78'))
    },
  },
  spark: {
    air: spread(6, '#1c1c4e', '#30307a', '#5046a2', '#7d64c2', '#b18ad2', '#f0c0d0'), halo: hex('#fff3a6'), at: [24, 24],
    paint(layer) {
      const bolt = (points: readonly Point[]) => {
        layer.line(points, hex('#ffd84a'), 2)
        layer.line(points, hex('#fffde0'), 1)
      }
      bolt([[4, 0], [9, 9], [5, 11], [12, 22], [8, 23], [11, 32]])
      bolt([[43, 3], [38, 13], [43, 15], [37, 28]])
      layer.fill(0, 43, NOOK, NOOK, (x, y) => ((x + y) % 6 < 3 ? hex('#1b1840') : hex('#2b2660')))
    },
  },
  frost: {
    air: spread(6, '#3d6fae', '#5f97c9', '#8abfe0', '#b6dff0', '#dcf3f6', '#fbffff'), halo: hex('#ffffff'),
    paint(layer) {
      const shard = (x: number, high: number, wide: number, lean: number) => {
        layer.poly([[x - wide, NOOK], [x + lean, NOOK - high], [x, NOOK]], hex('#d9f5fc'))
        layer.poly([[x, NOOK], [x + lean, NOOK - high], [x + wide, NOOK]], hex('#6fa9d6'))
      }
      shard(4, 26, 5, -2)
      shard(12, 14, 4, 1)
      shard(44, 30, 5, 2)
      shard(36, 15, 4, -1)
      const next = random('flakes')
      for (let i = 0; i < 16; i++) layer.dot(next() * NOOK, next() * 36, hex('#ffffff'))
    },
  },
  venom: {
    air: spread(6, '#2c1a4e', '#4b2a72', '#75408f', '#a75ca0', '#d98cab', '#ffc8b4'), halo: hex('#e8ffa0'), at: [24, 22],
    paint(layer) {
      wave(layer, 44, 3, 11, 2, hex('#6fbf4a'), hex('#e6ff9a'))
      wave(layer, 48, 3, 14, 8, hex('#3f8f4a'), hex('#a8e060'))
      for (const [x, y, r] of [[6, 30, 3], [13, 37, 2], [41, 26, 3], [35, 36, 2], [43, 10, 2]] as const) {
        layer.ellipse(x, y, r, r, hex('#a8e060'))
        layer.ellipse(x, y, r - 1, r - 1, hex('#6fbf6a'))
        layer.dot(x - 1, y - 1, hex('#f8ffd0'))
      }
    },
  },
  gloom: {
    air: spread(6, '#141536', '#20234f', '#31366e', '#4a5290', '#7683b8', '#b4c4de'), halo: hex('#f4f6da'), at: [24, 20],
    paint(layer) {
      layer.ellipse(37, 9, 6, 6, hex('#f4f0cf'))
      layer.ellipse(35, 8, 5, 5, hex('#fffceb'))
      layer.fill(0, 34, NOOK, NOOK, (x, y) => (noise(x / 7, y / 3, 6) + (y - 34) / 18 > 0.62 ? mix(hex('#5b6aa4'), hex('#1b1d44'), (y - 34) / 14) : undefined))
      for (const [x, y] of [[5, 7], [13, 14], [44, 25], [8, 24]] as const) layer.dot(x, y, hex('#dfe8ff'))
    },
  },
  lumen: {
    air: spread(6, '#d69a8a', '#eebb98', '#f9d6a4', '#ffeab8', '#fff6d6', '#ffffff'), halo: hex('#ffffff'), at: [24, 18],
    paint(layer) {
      layer.fill(0, 0, NOOK, NOOK, (x, y) => {
        const turn = Math.atan2(y - 18, x - 24)
        const far = Math.hypot(x - 24, y - 18)
        return far > 16 && Math.floor(((turn / Math.PI) * 9 + 18.5) % 2) === 0 ? mix(layer.color(x, y), hex('#fffdf0'), 0.6) : undefined
      })
      layer.fill(0, 42, NOOK, NOOK, (x, y) => (y > 42 + Math.sin(x / 6) * 1.5 ? hex('#cf8f94') : undefined))
      layer.fill(0, 42, NOOK, NOOK, (x, y) => (Math.abs(y - 43 - Math.sin(x / 6) * 1.5) < 0.8 ? hex('#fff2d8') : undefined))
    },
  },
}

// A small painted ground behind a portrait
export function nook(name: Nook): Layer {
  const { air, halo, at: [cx, cy] = [24, 22], paint } = LOOKS[name]
  const layer = new Layer(NOOK, NOOK)
  layer.rect(0, 0, NOOK, NOOK, (x, y) => dither(air, y / NOOK, x, y))
  paint(layer)
  // Light where the head will be, dusk in the corners
  layer.each((color, x, y) => {
    const near = 1 - Math.hypot((x - cx) / 21, (y - cy) / 21)
    if (near > 0) return mix(color, halo, (Math.floor(near * 4 + bayer(x, y)) / 4) * 0.72)
    const deep = Math.hypot((x - 24) / 34, (y - 24) / 34) - 0.86
    return deep > 0 ? mix(color, hex('#1a1438'), Math.min(0.4, Math.floor(deep * 14 + bayer(x, y)) * 0.12)) : undefined
  })
  return layer
}
