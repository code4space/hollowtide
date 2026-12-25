import type { Role } from '@hollowtide/contracts'
import { POSES, type Look } from '../../../stage/creature'
import { during } from '../../../stage/canvas'

export interface Doing extends Look { x?: number; lift?: number; mote?: Mote }
export type Mote = 'sleep' | 'spark' | 'drop' | 'petal' | 'light' | 'puff'

// One turn of something they do when nobody asks. t runs from 0 to 1.
export interface Pastime { lasts: number; at: (t: number) => Doing }

const idle = (t: number, speed = 6) => Math.floor(t * speed * 6) % 6
const hop = (t: number, from: number, to: number, high: number) => Math.sin(during(t, from, to) * Math.PI) * high

const nap: Pastime = { lasts: 6, at: (t) => ({ frame: POSES.blink, tall: 0.95 + Math.sin(t * Math.PI * 4) * 0.025, wide: 1.02, mote: 'sleep' }) }
const splash: Pastime = {
  lasts: 5.2,
  at: (t) => (t > 0.55 && t < 0.72 ? { back: true, lift: hop(t, 0.55, 0.72, 16), mote: t > 0.68 ? 'drop' : undefined } : { back: t < 0.8, frame: idle(t, 5) }),
}
const juggle: Pastime = { lasts: 3.6, at: (t) => ({ flip: true, frame: Math.floor(t * 8) % 2 ? POSES.cast : idle(t), mote: 'drop' }) }
const kick: Pastime = {
  lasts: 4.4,
  at: (t) => (t > 0.5 && t < 0.62 ? { flip: true, frame: POSES.windup } : t >= 0.62 && t < 0.74 ? { flip: true, frame: POSES.strike, x: 4, mote: 'spark' } : { flip: true, frame: idle(t, 4) }),
}
const float: Pastime = { lasts: 5, at: (t) => ({ flip: t > 0.5, lift: 9 + Math.sin(t * Math.PI * 4) * 7, lean: Math.sin(t * Math.PI * 2) * 0.08, frame: idle(t, 7), mote: 'puff' }) }
const bounce: Pastime = { lasts: 2.4, at: (t) => ({ flip: true, lift: hop(t % 0.34, 0, 0.26, 13), tall: t % 0.34 > 0.27 ? 0.92 : 1, frame: 0, mote: t % 0.34 > 0.3 ? 'spark' : undefined }) }
const sing: Pastime = { lasts: 5, at: (t) => ({ flip: true, frame: t > 0.4 && t < 0.75 ? POSES.cast : idle(t, 5), mote: t > 0.4 && t < 0.75 ? 'petal' : undefined }) }
const signal: Pastime = { lasts: 4.6, at: (t) => ({ back: t < 0.5, flip: true, frame: t > 0.62 && t < 0.8 ? POSES.cast : idle(t, 5), mote: t > 0.62 && t < 0.8 ? 'light' : undefined }) }
const scout: Pastime = { lasts: 5.4, at: (t) => ({ flip: t > 0.3 && t < 0.62, back: t >= 0.62 && t < 0.86, frame: idle(t, 5), lift: hop(t, 0.62, 0.68, 6) }) }

const OWN: Record<string, Pastime> = {
  brinepup: splash, cairnlet: nap, lampinch: signal, cinderkid: kick, kitelet: float, hopfuse: bounce, nudibrat: juggle, thimbloom: sing, erminkle: scout, mopewing: nap,
}
const USUAL: Record<Role, Pastime> = { Tanker: nap, Combat: kick, Support: sing }

export const pastimeOf = (sprite: string, role: Role) => OWN[sprite] ?? USUAL[role]
