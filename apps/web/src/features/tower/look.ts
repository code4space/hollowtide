import type { Storey } from './floors'

// Names of pictures built by art/spire
const ROOMS = ['crates', 'lamps', 'chalk', 'nets', 'clocks', 'bunks', 'bells', 'jars', 'charts']
const TRIMS = {
  wet: ['weed', 'hoist'],
  stone: ['nest', 'ivy', 'balcony', 'patch', 'pennants', 'hoist'],
  high: ['vane', 'patch', 'chime', 'lookout', 'pennants'],
}
const NARROW = ['weed', 'ivy', 'patch']

export interface Look {
  room: string
  lit: boolean
  zone: keyof typeof TRIMS
  // Where the stairs up stand
  side: 'left' | 'right'
  size: 'low' | 'tall' | 'hall'
  trim: { name: string; narrow: boolean } | null
}

export const zoneOf = (floor: number): Look['zone'] => (floor <= 3 ? 'wet' : floor < 20 ? 'stone' : 'high')
const roomOf = ({ floor, kind }: Storey) =>
  kind === 'boss' ? 'throne' : kind === 'elite' ? 'guard' : floor === 1 ? 'gate' : ROOMS[(floor * 5 + Math.floor(floor / 10)) % ROOMS.length]!

// The same floor always looks the same
export function lookOf(storey: Storey): Look {
  const { floor, kind, here, below } = storey
  const zone = zoneOf(floor)
  const name = floor % 2 ? null : TRIMS[zone][(floor / 2) % TRIMS[zone].length]!
  return {
    room: roomOf(storey),
    // Elites and bosses keep their own fire
    lit: below || (here && kind === 'normal'),
    zone,
    side: floor % 2 ? 'right' : 'left',
    size: kind === 'boss' ? 'hall' : kind === 'elite' || here ? 'tall' : 'low',
    trim: name ? { name, narrow: NARROW.includes(name) } : null,
  }
}

export const STAIRS: Record<Look['size'], number> = { low: 42, tall: 66, hall: 84 }

const CARE = ['blanket', 'salts', 'pockets', 'stove', 'lungs']
const MIGHT = ['whetstone', 'barnacle', 'breeze', 'keel', 'practice']
const BARGAIN = ['reckless', 'ballast', 'coat', 'chair', 'hairline', 'lowwater']

// Undrawn boons burn plain amber
export const tintOf = (id: string) => (CARE.includes(id) ? 'care' : BARGAIN.includes(id) ? 'bargain' : 'might')
export const lanternOf = (id: string) => `boon-${[...CARE, ...MIGHT, ...BARGAIN].includes(id) ? id : 'unknown'}`
