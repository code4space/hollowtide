import { TAU } from '../kit.ts'
import type { Glass } from './skins.ts'

// Every number is 0 while it only breathes and ticks
export interface Stance {
  // Turns 0 to 1 over one idle loop
  t: number
  breath: number
  // How far the lids are apart, 1 awake
  open: number
  // The flipper it holds before itself: 1 lifts it over the dial
  hand: number
  // And comes down with it
  slap: number
  // Onto the bell on its back
  ring: number
  // Back at the key, to wind itself up
  wind: number
  // The other one, drawn back for a paddle
  heave: number
  // And down on somebody
  slam: number
  lunge: number
  rear: number
  // The beak apart
  gape: number
  hurt: number
  // Stopped: head down, springs out
  jam: number
  // Lies down, head drawn in
  rest: number
  // Swing of the bell, -1 to 1
  toll: number
  // Teeth of the edge, on their way to the next
  spin: number
  // Turns of the key and swings of the pendulum in one loop
  pace: number
  // Plates of the shell stand open, with the works in between
  works: number
  glass: Glass
  // Works lit from inside
  lit: number
  // The hour it holds in its mouth
  held: boolean
  // Only portraits have these baked in, the browser draws the rest
  drawn: boolean
}
export const swing = (s: Stance, amount: number, delay = 0) => Math.sin((s.t - delay) * TAU) * amount * (1 - s.rest * 0.6) * (1 - s.jam * 0.7)
// Runs with the clock, and stands still with it
export const beat = (s: Stance, amount: number, delay = 0) => (s.jam ? 0 : Math.sin((s.t * s.pace - delay) * TAU) * amount)
