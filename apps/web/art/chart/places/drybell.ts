import { hex } from '../../kit/color.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { pick, spread } from '../../scenes/kit/color.ts'
import { bell, bellTower } from '../../scenes/kit/landmarks.ts'
import { gull, perched } from '../../scenes/kit/built.ts'
import { tuft } from '../../scenes/kit/nature.ts'
import { DRYBELL } from '../../scenes/palettes.ts'
import { arch, banner, basin, boulder, campfire, type Draw, REDS, rival, strand, tent } from './parts.ts'

const WATER = spread(5, '#1f7f9c', '#4fbcc4', '#c9f6ea')
const pools: Draw = (layer, x, base) => {
  basin(layer, x - 11, base - 7, 11, DRYBELL.shell, WATER)
  basin(layer, x + 11, base - 9, 9, DRYBELL.shell, WATER)
  basin(layer, x + 2, base, 14, DRYBELL.shell, WATER)
  layer.sprite(['c.....c', '.c.c.c.', '.crrrc.', 'crrrrrc', '.c.c.c.'], { c: REDS[1]!, r: REDS[2]! }, x + 9, base - 6)
  layer.sprite(['..o..', 'ooooo', '.ooo.', '.o.o.'], { o: hex('#f2a65a') }, x - 6, base - 4)
}
const kelp: Draw = (layer, x, base) => {
  const green = spread(4, '#2c5a3c', '#5b8f45', '#a9c25c')
  for (const [dx, tall, lean] of [[-15, 29, -2], [-6, 45, 2], [5, 38, -2], [14, 27, 2]] as const) {
    for (let up = 7, side = 1; up < tall - 2; up += 7, side = -side) layer.poly([[x + dx, base - up + 2], [x + dx + side * 7, base - up - 3], [x + dx, base - up - 1]], green[side > 0 ? 1 : 2]!)
    strand(layer, [[x + dx, base], [x + dx + lean, base - tall * 0.35], [x + dx - lean, base - tall * 0.7], [x + dx + lean, base - tall]], green, 4)
  }
  for (const [dx, up] of [[-7, 30], [8, 26]] as const) layer.sprite(['y.', '.d'], { y: hex('#ffe680'), d: hex('#2a1a30') }, x + dx, base - up)
}
const cliffs: Draw = (layer, x, base) => {
  boulder(layer, x - 6, base, 28, 36, DRYBELL.tower.stone.slice(1), 4)
  boulder(layer, x + 11, base, 20, 23, DRYBELL.tower.stone.slice(1), 8)
  layer.fill(x + 1, base - 26, x + 4, base - 4, (px, py) => pick(WATER, 0.5 + noise(px * 1.7, py / 4, 3) * 0.6))
  basin(layer, x + 3, base, 10, DRYBELL.shell, WATER)
  layer.ellipse(x - 10, base - 36, 7, 3, DRYBELL.wood[2]!)
  for (const [dx, ink] of [[-13, '#ffd879'], [-9, '#9fe3da'], [-7, '#ff9d94']] as const) layer.rect(x + dx, base - 39, 2, 2, hex(ink))
  perched(layer, x + 9, base - 23, hex('#fffaf0'), hex('#a9b4c4'))
  gull(layer, x + 14, base - 36, hex('#fffaf0'), hex('#a9b4c4'))
}
const stair: Draw = (layer, x, base) => {
  arch(layer, x, base, 30, 32, DRYBELL.tower.stone, hex('#1c1a38'))
  for (let i = 0; i < 6; i++) layer.rect(x - 9 + i, base - 1 - i * 3, 18 - i * 2, 3, pick(DRYBELL.tower.stone, 0.75 - i * 0.12))
  tuft(layer, x - 12, base, 8, spread(4, '#2c5a3c', '#5b8f45', '#a9c25c'), 'sa', 1)
  tuft(layer, x + 12, base, 6, spread(4, '#2c5a3c', '#5b8f45', '#a9c25c'), 'sb', -1)
}
const bellfoot: Draw = (layer, x, base) => {
  layer.rect(x + 2, base - 40, 20, 40, (px, py) => pick(DRYBELL.tower.stone, 0.62 - (px - x) * 0.012 - (py % 5 === 0 || (px + Math.floor(py / 5) * 5) % 9 === 0 ? 0.18 : 0)))
  for (const dx of [2, 9, 16]) layer.rect(x + dx, base - 44, 5, 5, DRYBELL.tower.stone[4]!)
  tent(layer, x - 5, base, spread(5, '#8f3a4c', '#dd6a53', '#fcd9a0'), { width: 28, height: 20 })
  campfire(layer, x + 15, base)
}
const dryBell: Draw = (layer, x, base) => {
  const { wood, tower } = DRYBELL
  for (const side of [-19, 17]) layer.rect(x + side, base - 44, 4, 44, (px) => pick(wood, px - x - side < 2 ? 0.7 : 0.35))
  layer.rect(x - 23, base - 47, 47, 5, (_px, py) => pick(wood, 0.9 - (py - base + 47) * 0.14))
  layer.line([[x - 17, base - 32], [x - 9, base - 43]], wood[2]!, 2)
  layer.line([[x + 18, base - 32], [x + 10, base - 43]], wood[1]!, 2)
  bell(layer, x, base - 42, 27, tower.bronze)
  layer.line([[x, base - 14], [x + 1, base - 5]], hex('#6e4448'), 2)
  for (const side of [-18, 19]) banner(layer, x + side, base - 40, 19, REDS)
}
export const DRYBELL_PLACES: Record<string, Draw | string> = {
  landing: 'dinghy', tidepools: pools, wreck: 'wreck', crossing: (layer, x, base) => rival(layer, x, base, spread(4, '#1d5f63', '#3fa39a', '#bdeed2')),
  hut: (layer, x, base) => {
    tent(layer, x - 4, base, spread(5, '#b98a5c', '#f0dcb4', '#fffaf0'))
    campfire(layer, x + 15, base)
  },
  kelp, cliffs, belltower: (layer, x, base) => bellTower(layer, x, base, 56, DRYBELL.tower), stair, bellfoot, warden: dryBell,
}
