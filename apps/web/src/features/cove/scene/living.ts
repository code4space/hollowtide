import type { SoundName } from '../../../audio/names'
import type { Atlas } from '../../hub/scene/atlas'
import type { Ctx } from '../../hub/scene/canvas'
import type { Light } from '../../hub/scene/light'
import type { Particles } from '../../hub/scene/particles'
import type { Floor } from './floor'

// Whoever may startle or cheer something
export interface Guest { x: number; y: number; speed: number; cheerful: boolean; drifter: boolean }
export interface Drawn { x: number; y: number; draw: (ctx: Ctx) => void }
export type Sound = (name: SoundName, options?: { pitch?: number; delay?: number }) => void

export interface Tools {
  atlas: Atlas
  bits: Particles
  floor: Floor
  sound: Sound
  light: () => Light
  // A line of text for the player
  say: (text: string) => void
  random: () => number
}

// A small part of the Cove that lives by itself
export interface Living {
  step: (dt: number, guests: readonly Guest[], time: number) => void
  items: (time: number) => Drawn[]
  // Light on top of everything
  glow?: (ctx: Ctx, time: number) => void
}

export const gap = (a: { x: number; y: number }, x: number, y: number) => Math.hypot(a.x - x, (a.y - y) * 1.6)
export const nearest = (guests: readonly Guest[], x: number, y: number) => guests.reduce((least, guest) => Math.min(least, gap(guest, x, y)), Infinity)
