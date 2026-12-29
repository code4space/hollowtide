import type { MoveName } from '../../stage/moves'
import type { Body } from './cast'
import type { Kit } from './kit'

export type Aim = 'caster' | 'target' | 'foes' | 'team' | 'all'
export interface Shot { on: Aim; zoom: number }

// The staging of one ultimate. Called, struck and left behind within about two and a half seconds
export interface UltimateScene {
  // Milliseconds until the blow is on its way, and until it lands
  rise: number
  strike: number
  // What the caster itself does
  move: MoveName
  // What its teammates do while it strikes, an act of moves.css
  crew?: string
  // How dark it gets, 0 to 1
  dark?: number
  shots?: { rise?: Shot; strike?: Shot }
  // Milliseconds for what is told before the first blow, which falls right after
  lead?: number
  onRise?: (kit: Kit) => void
  onStrike?: (kit: Kit) => void
  // Many small blows: on its way to each, and how long that takes
  shot?: number
  onShot?: (kit: Kit, at: Body, count: number) => void
  onHit?: (kit: Kit, at: Body, count: number) => void
}
export const RISE = { least: 600, most: 1100 }
export const STRIKE = { least: 150, most: 1300 }
export const LONGEST = 2100
export const scene = (one: UltimateScene) => one
