import type { AlmanacChapterId } from '@hollowtide/contracts'
import { rgb, type Rgb } from './canvas'
import type { Life } from './life/kinds'

export type DioramaPlace = AlmanacChapterId
export type Plane = 'back' | 'mid' | 'ground' | 'front'

export interface Lamp { plane: Plane; x: number; y: number; radius: number; color: Rgb; power: number; beat: number; flat?: number }

export interface PlaceLook {
  // What the air does to colours: share of light, then what shadows gain
  light: Rgb
  ambient: Rgb
  rim: Rgb
  // The side the light comes from
  sun: -1 | 1
  shade: Rgb
  // Rows of still water that shiver
  water?: readonly [number, number]
  // How much of itself a driftkin sees on the floor
  mirror?: number
  lamps?: readonly Lamp[]
  life: readonly Life[]
}

const lamp = (plane: Plane, x: number, y: number, radius: number, color: string, power: number, beat = 1, flat = 1): Lamp => ({ plane, x, y, radius, color: rgb(color), power, beat, flat })

export const PLACES: Record<DioramaPlace, PlaceLook> = {
  tide: {
    light: [1, 1, 0.98], ambient: [4, 6, 10], rim: rgb('#fff4cf'), sun: -1, shade: rgb('#2c3f63'), water: [126, 158],
    life: [
      { kind: 'glints', color: rgb('#ffffff'), area: [0, 128, 320, 152], count: 26, plane: 'back' },
      { kind: 'glints', color: rgb('#f2fff0'), area: [196, 203, 282, 217], count: 9, plane: 'ground' },
      { kind: 'gulls', color: rgb('#ffffff'), tip: rgb('#5c8fb4'), area: [0, 40, 320, 74] },
      { kind: 'motes', color: rgb('#fff6d0'), count: 9, area: [60, 60, 260, 190], front: true },
    ],
  },
  ember: {
    light: [0.96, 0.84, 0.8], ambient: [22, 4, 10], rim: rgb('#ff9a4a'), sun: -1, shade: rgb('#1c0f26'), water: [128, 150],
    lamps: [lamp('mid', 80, 150, 58, '#ff7a2a', 0.62), lamp('mid', 250, 145, 30, '#ff8a3a', 0.55, 2)],
    life: [
      { kind: 'embers', colors: ['#fff0b0', '#ffb040', '#ff6a2a', '#a8302a'].map(rgb), count: 26, area: [40, 20, 280, 176] },
      { kind: 'embers', colors: ['#fff6cf', '#ffc050', '#ff7a30', '#c03a2a'].map(rgb), count: 9, area: [20, 60, 300, 236], front: true },
      { kind: 'flow', color: rgb('#fffbe0'), path: [[96, 159], [118, 166], [150, 170], [196, 168], [246, 172], [318, 185]], count: 12 },
    ],
  },
  bloom: {
    light: [0.98, 1, 0.94], ambient: [2, 8, 4], rim: rgb('#fff8b8'), sun: 1, shade: rgb('#123b40'), water: [136, 156],
    life: [
      { kind: 'petals', colors: ['#ffe2e4', '#ffbccb', '#f48eab'].map(rgb), count: 16, area: [0, 30, 320, 206] },
      { kind: 'petals', colors: ['#fff4f2', '#ffc9d4'].map(rgb), count: 6, area: [0, 20, 320, 240], front: true },
      { kind: 'motes', color: rgb('#fbffb8'), count: 20, area: [70, 50, 270, 190] },
      { kind: 'butterflies', colors: ['#fff3c4', '#f7a9c4'].map(rgb), area: [90, 110, 250, 176] },
      { kind: 'glints', color: rgb('#fdffdc'), area: [120, 138, 250, 155], count: 10, plane: 'back' },
    ],
  },
  gale: {
    light: [1, 1, 1], ambient: [2, 6, 10], rim: rgb('#ffffff'), sun: -1, shade: rgb('#1d5564'),
    life: [
      { kind: 'kites', at: [[118, 58, '#f26d5b', '#ffd35c'], [172, 34, '#4fb3c4', '#fff3d2'], [92, 30, '#a478d0', '#ffc4d6']] },
      { kind: 'gusts', color: rgb('#ffffff'), count: 7, area: [0, 40, 320, 226] },
      { kind: 'seeds', color: rgb('#fffdf0'), count: 10, area: [0, 70, 320, 220], front: true },
    ],
  },
  stone: {
    light: [1, 0.95, 0.88], ambient: [10, 2, 4], rim: rgb('#ffeab4'), sun: 1, shade: rgb('#35224a'),
    life: [
      { kind: 'motes', color: rgb('#fff0c0'), count: 34, area: [80, 30, 250, 196] },
      { kind: 'motes', color: rgb('#fff6da'), count: 8, area: [40, 90, 290, 226], front: true },
      { kind: 'gulls', color: rgb('#5f4a78'), tip: rgb('#3a2446'), area: [70, 24, 250, 62] },
    ],
  },
  spark: {
    light: [0.86, 0.84, 1], ambient: [10, 4, 22], rim: rgb('#ffd890'), sun: 1, shade: rgb('#0b0c2a'), water: [142, 158], mirror: 0.16,
    lamps: [
      ...([[108, 92], [120, 98], [134, 102], [148, 104], [163, 103], [181, 97], [199, 84]] as const).map(([x, y], i) => lamp('back', x, y, 12, '#ffb84a', 0.5, i)),
      lamp('back', 238, 20, 34, '#ffd76a', 0.34, 3), lamp('front', 22, 141, 26, '#ffd76a', 0.3, 5),
    ],
    life: [
      { kind: 'swells', color: rgb('#b48cff'), at: [[70, 30, 64], [262, 46, 58], [150, 96, 46]] },
      { kind: 'arcs', color: rgb('#fff6c0'), glow: rgb('#ffe066'), at: [[238, 18, 'back'], [22, 139, 'front']] },
      { kind: 'rain', color: rgb('#b9c4f0'), count: 16, area: [0, 0, 320, 240] },
    ],
  },
  frost: {
    light: [0.9, 0.97, 1], ambient: [4, 12, 26], rim: rgb('#b8ffe0'), sun: 1, shade: rgb('#2c4a88'), mirror: 0.12,
    lamps: [lamp('mid', 80, 152, 30, '#ff9a3c', 0.5)],
    life: [
      { kind: 'veil', color: rgb('#3fe0a0'), area: [0, 18, 320, 62], power: 0.4 },
      { kind: 'snow', color: rgb('#d6ecf6'), count: 46, area: [0, 0, 320, 206], size: 1 },
      { kind: 'snow', color: rgb('#ffffff'), count: 15, area: [0, 0, 320, 240], size: 2, front: true },
      { kind: 'glints', color: rgb('#ffffff'), area: [160, 196, 270, 214], count: 8, plane: 'ground' },
    ],
  },
  venom: {
    light: [0.94, 0.88, 1], ambient: [16, 2, 18], rim: rgb('#ffc6cf'), sun: -1, shade: rgb('#120a2c'), water: [148, 166],
    lamps: ([[92, 102, '#a8f050'], [106, 108, '#50e0b0'], [121, 92, '#ff9ac0'], [36, 81, '#50e0b0'], [49, 96, '#ff9ac0']] as const).map(([x, y, color], i) => lamp('mid', x, y, 13, color, 0.5, i)),
    life: [
      { kind: 'fog', color: rgb('#f0a8c4'), y: 148, thick: 12, power: 0.34 },
      { kind: 'bubbles', color: rgb('#f2ffa8'), edge: rgb('#8fd84a'), pools: [[84, 206, 34, 6], [246, 192, 36, 5], [214, 226, 22, 4]] },
      { kind: 'motes', color: rgb('#d8ff8a'), count: 20, area: [30, 60, 290, 200] },
      { kind: 'fog', color: rgb('#c884c4'), y: 214, thick: 10, power: 0.22, front: true },
    ],
  },
  gloom: {
    light: [0.8, 0.86, 1], ambient: [6, 10, 28], rim: rgb('#d5e6ee'), sun: 1, shade: rgb('#05061c'), water: [140, 170], mirror: 0.14,
    lamps: [lamp('mid', 92, 106, 40, '#ff9a3c', 0.56), lamp('mid', 92, 166, 32, '#ff9a3c', 0.24, 1, 0.4)],
    life: [
      { kind: 'glints', color: rgb('#f4f8dc'), area: [170, 142, 222, 172], count: 16, plane: 'back' },
      { kind: 'fog', color: rgb('#8aa0c4'), y: 146, thick: 13, power: 0.36 },
      { kind: 'wisps', color: rgb('#a9f0e0'), at: [[126, 128], [240, 116], [212, 178]] },
      { kind: 'fog', color: rgb('#6f86b4'), y: 216, thick: 12, power: 0.26, front: true },
    ],
  },
  lumen: {
    light: [1, 0.97, 0.92], ambient: [10, 6, 6], rim: rgb('#fffbe0'), sun: -1, shade: rgb('#5a4f8a'), water: [130, 162], mirror: 0.16,
    lamps: [lamp('mid', 238, 44, 30, '#fff0a0', 0.46, 2)],
    life: [
      { kind: 'glints', color: rgb('#ffffff'), area: [90, 130, 150, 160], count: 20, plane: 'back' },
      { kind: 'motes', color: rgb('#fffbe0'), count: 26, area: [50, 40, 280, 196] },
      { kind: 'sparkles', color: rgb('#ffffff'), count: 7, area: [90, 120, 236, 214] },
      { kind: 'gulls', color: rgb('#ffffff'), tip: rgb('#c9a0b8'), area: [0, 34, 320, 70] },
    ],
  },
  warden: {
    light: [0.86, 0.96, 1], ambient: [4, 14, 24], rim: rgb('#b6f4dc'), sun: 1, shade: rgb('#060a26'), mirror: 0.2,
    lamps: ([[34, 116, '#ffc860'], [84, 122, '#8af070'], [236, 122, '#8fe0f0'], [286, 116, '#7aa4ff']] as const).map(([x, y, color], i) => lamp('mid', x, y, 26, color, 0.5, i * 2)),
    life: [
      { kind: 'veil', color: rgb('#4fd8b0'), area: [0, 34, 320, 110], power: 0.24 },
      { kind: 'bubbles', color: rgb('#dcf8e8'), edge: rgb('#5fb8b0'), pools: [[130, 150, 60, 4], [210, 140, 50, 4]], long: 80 },
      { kind: 'fog', color: rgb('#a3d8d8'), y: 158, thick: 9, power: 0.4 },
      { kind: 'motes', color: rgb('#c8ffe8'), count: 12, area: [50, 60, 280, 200], front: true },
    ],
  },
  sleeper: {
    light: [0.72, 0.84, 1], ambient: [4, 12, 30], rim: rgb('#8fe6d8'), sun: 1, shade: rgb('#04061a'), mirror: 0.08,
    lamps: [lamp('back', 210, 59, 22, '#ffc861', 0.4, 1), lamp('back', 224, 143, 9, '#ffb43a', 0.3, 5)],
    life: [
      { kind: 'bubbles', color: rgb('#c9f8ec'), edge: rgb('#4a9fb0'), pools: [[108, 146, 26, 3], [224, 140, 22, 4], [160, 176, 70, 3]], long: 110 },
      { kind: 'fog', color: rgb('#4f7fb0'), y: 164, thick: 10, power: 0.3 },
      { kind: 'motes', color: rgb('#a9f0e0'), count: 16, area: [50, 40, 280, 200] },
      { kind: 'motes', color: rgb('#e6fff4'), count: 6, area: [30, 80, 290, 226], front: true },
    ],
  },
}
