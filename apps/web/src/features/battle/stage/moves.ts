import type { SpritePose } from '../../../ui/CreatureSprite'

// Where it stands: at home, a step back, at its target, right on top of it, in the middle of the foes, past them, or at whoever is hit next
export type Spot = 'home' | 'back' | 'target' | 'over' | 'foes' | 'beyond' | 'each'
interface Half { spot: Spot; act: string; pose: SpritePose }
const half = (spot: Spot, act: string, pose: SpritePose): Half => ({ spot, act, pose })

// What a body does in an ultimate. Each act is an animation in moves.css
export const MOVES = {
  stand: [half('home', 'brace', 'windup'), half('home', 'proclaim', 'cast')],
  still: [half('home', 'still', 'idle'), half('home', 'still', 'idle')],
  shiver: [half('home', 'tremble', 'windup'), half('home', 'tremble', 'cast')],
  sing: [half('home', 'sway', 'cast'), half('home', 'sway', 'cast')],
  float: [half('home', 'lift', 'cast'), half('home', 'hover', 'cast')],
  charge: [half('back', 'tremble', 'windup'), half('target', 'dash', 'strike')],
  leap: [half('home', 'crouch', 'windup'), half('target', 'arc', 'strike')],
  crash: [half('home', 'skyward', 'windup'), half('foes', 'plunge', 'strike')],
  vanish: [half('home', 'vanish', 'windup'), half('target', 'appear', 'strike')],
  // Ready to jump, or high up, and then simply not there
  elsewhere: [half('home', 'crouch', 'windup'), half('home', 'hidden', 'strike')],
  aloft: [half('home', 'skyward', 'windup'), half('home', 'hidden', 'strike')],
  ebb: [half('home', 'sink', 'windup'), half('home', 'surface', 'cast')],
  gone: [half('home', 'vanish', 'windup'), half('home', 'hidden', 'strike')],
  roll: [half('back', 'spinUp', 'windup'), half('beyond', 'spin', 'strike')],
  stampede: [half('back', 'paw', 'windup'), half('beyond', 'gallop', 'strike')],
  dive: [half('home', 'skyward', 'windup'), half('each', 'swoop', 'strike')],
  blink: [half('home', 'tremble', 'windup'), half('each', 'cut', 'strike')],
  burrow: [half('home', 'sink', 'windup'), half('target', 'burstOut', 'strike')],
  howl: [half('home', 'proclaim', 'cast'), half('target', 'arc', 'strike')],
  hiccup: [half('home', 'swell', 'cast'), half('home', 'hiccup', 'cast')],
  parade: [half('home', 'brace', 'windup'), half('home', 'hop', 'cast')],
  giant: [half('home', 'swell', 'windup'), half('target', 'gulp', 'strike')],
  devour: [half('home', 'swell', 'windup'), half('over', 'gobble', 'strike')],
  stomp: [half('home', 'crouch', 'windup'), half('home', 'stomp', 'strike')],
} as const satisfies Record<string, readonly [Half, Half]>
export type MoveName = keyof typeof MOVES
