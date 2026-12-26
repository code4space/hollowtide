import { hex, type RGB } from '../kit/color.ts'
import { spread } from '../scenes/kit/color.ts'

export const PAPER = hex('#f8eed6')
export const LEATHER = spread(8, '#1f0f16', '#38191f', '#552630', '#73353a', '#955049', '#b97560')
export const BRASS = spread(8, '#3d2208', '#7d4c10', '#c4842a', '#f0ae3c', '#ffd67e', '#fff3c4')
export const INK = hex('#2a2444')
export const SEPIA = spread(6, '#3a2a2c', '#6b4d3c', '#98754f', '#c2a070', '#e0c896')

export const CHAPTERS = ['tide', 'ember', 'bloom', 'gale', 'stone', 'spark', 'frost', 'venom', 'gloom', 'lumen', 'warden', 'sleeper'] as const
export type Chapter = (typeof CHAPTERS)[number]

// Dark, middle, light: cloth and wax of a chapter
export const CLOTH: Record<Chapter | 'contents' | 'index' | 'secret', readonly [string, string, string]> = {
  contents: ['#4a1f2a', '#8e3b40', '#c96a58'], index: ['#1f2a4c', '#3b4f83', '#7189b8'], secret: ['#5c0f1c', '#a8242c', '#e2574a'],
  tide: ['#143f78', '#3d86cc', '#8cc8f6'], ember: ['#7c2410', '#dc5a2c', '#ff9a68'], bloom: ['#205a2c', '#4f9f45', '#96d880'],
  gale: ['#2f686e', '#7fc0ba', '#cdf0e8'], stone: ['#52391f', '#9c7c54', '#d2b78c'], spark: ['#7d5a00', '#e8b830', '#ffe98a'],
  frost: ['#3a749c', '#9cd2ec', '#eafaff'], venom: ['#481c62', '#8544a8', '#c186dc'], gloom: ['#17132e', '#454070', '#837cb4'],
  lumen: ['#8a6820', '#ead68c', '#fffbe0'], warden: ['#0f2f3a', '#2c6e72', '#e0ae4a'], sleeper: ['#120a2a', '#4a2f8c', '#f0a83c'],
}
export const cloth = (name: keyof typeof CLOTH): RGB[] => spread(7, ...CLOTH[name])

export const EMBLEMS: Record<Chapter | 'secret', readonly string[]> = {
  tide: ['..###....', '.#...#...', '#..#..#..', '#.#.#.#..', '#..#..##.', '.#......#', '..######.'],
  ember: ['....#....', '...##....', '..##.#...', '.##..##..', '.#.#..#..', '.#.##.#..', '..####...'],
  bloom: ['..#.#....', '.#####...', '.##.##...', '.#####...', '..#.#....', '...#.##..', '...###...'],
  gale: ['...####..', '.......#.', '#######..', '.........', '######...', '......#..', '...###...'],
  stone: ['....#....', '...###...', '..##.##..', '.##.#.##.', '##.###.##', '.........', '#########'],
  spark: ['....##...', '...##....', '..##.....', '.######..', '....##...', '...##....', '..##.....'],
  frost: ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '..#.#.#..', '.#..#..#.', '....#....'],
  venom: ['....#....', '...###...', '..##.##..', '.##...##.', '.#.#.#.#.', '.##...##.', '..#####..'],
  gloom: ['...###...', '..##.....', '.##......', '.##......', '.##....#.', '..##..##.', '...####..'],
  lumen: ['....#....', '.#.....#.', '...###...', '#..###..#', '...###...', '.#.....#.', '....#....'],
  warden: ['.........', '..#####..', '.#.....#.', '#..###..#', '.#.....#.', '..#####..', '.........'],
  // An eye, almost shut
  sleeper: ['.........', '..#####..', '.#..#..#.', '#...#...#', '.#######.', '.#..#..#.', '.........'],
  secret: ['...###...', '..#...#..', '..#...#..', '.#######.', '.###.###.', '.###.###.', '.#######.'],
}
