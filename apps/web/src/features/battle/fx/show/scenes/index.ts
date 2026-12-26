import { scene, type UltimateScene } from '../scene'
import { DREAMS } from './dreams'
import { LAND } from './land'
import { NIGHT } from './night'
import { REFERENCE } from './reference'
import { SHORE } from './shore'

const SCENES: Record<string, UltimateScene> = { ...REFERENCE, ...SHORE, ...LAND, ...NIGHT, ...DREAMS }

// For anything nobody has staged yet
const PLAIN = scene({ rise: 760, strike: 320, move: 'charge', dark: 0.5 })

export const sceneOf = (id: string): UltimateScene => SCENES[id] ?? PLAIN
export const STAGED_ULTIMATES = Object.keys(SCENES)
