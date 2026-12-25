import { hex } from '../../kit/color.ts'
import { noise } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import { tower } from '../kit/built.ts'
import { ridge, streak } from '../kit/nature.ts'
import type { Hour } from './palette.ts'
import { piece } from './sheet.ts'

// A lighthouse on its rock
const isle = ({ land, stone, lamp, mist }: Hour) => piece('isle', 150, 74, [75, 66], (layer) => {
  ridge(layer, [[8, 66], [30, 58], [52, 50], [74, 46], [92, 50], [110, 57], [128, 60], [144, 66]], 68, land, { seed: 5, grain: 5 })
  tower(layer, 72, 50, 38, stone.slice(1, 6), lamp.glass)
  layer.each((under, _x, y) => mix(under, mist, 0.3 + Math.max(0, (y - 50) / 60)))
}, { lamp: [[72 - 75, 19 - 66]] })

const clouds = ({ clouds: ramp }: Hour) => ([['cloud-a', 260, 7, 'dusk1'], ['cloud-b', 190, 5, 'dusk2'], ['cloud-c', 130, 4, 'dusk3'], ['cloud-d', 84, 3, 'dusk4']] as const).map(([name, width, thick, seed]) =>
  piece(name, width, thick * 2 + 6, [width / 2, thick + 3], (layer) => {
    streak(layer, width * 0.44, thick + 3, width * 0.86, ramp, seed, thick)
    streak(layer, width * 0.68, thick + 1, width * 0.5, ramp, `${seed}b`, thick * 0.6)
  }))

const moon = piece('moon', 26, 26, [13, 13], (layer) => {
  layer.ellipse(13, 13, 10, 10, (x, y) => {
    if (Math.hypot(x - 17.5, y - 9.5) < 9.2) return undefined
    return pick([hex('#ffd9a0'), hex('#ffeec4'), hex('#fffbe6')], 1.1 - Math.hypot(x - 8, y - 15) / 14 + (noise(x / 3, y / 3, 3) - 0.5) * 0.4)
  })
})

const gulls = (ramp: Ramp) => ([['gull-a', ['b.....b', '.bb.bb.', '...t...']], ['gull-b', ['.......', 'bbb.bbb', '...t...']], ['gull-c', ['...t...', '.bbbbb.', 'b.....b']]] as const).map(([name, rows]) =>
  piece(name, 7, 3, [3, 1], (layer) => layer.sprite(rows, { b: ramp.at(-1)!, t: ramp.at(-2)! }, 0, 0)))

export const farPieces = (hour: Hour) => [isle(hour), ...clouds(hour), ...gulls(hour.stone)]
export const MOON = moon

const WATER_WIDE = 64
// Wide enough to hide the repeat under moving light
export const waterTile = ({ water }: Hour, height = 230) =>
  piece('water', WATER_WIDE, height, [0, 0], (layer) => layer.fill(0, 0, WATER_WIDE - 1, height - 1, (x, y) => {
    const near = y / height
    const swell = noise(x / (6 + near * 10), y / (1.2 + near * 2.4), 6, Math.round(WATER_WIDE / (6 + near * 10))) - 0.5
    return pick(water, near ** 0.7 * 0.94 + swell * (0.08 + near * 0.05))
  }))
