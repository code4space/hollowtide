import type { Role } from '@hollowtide/contracts'
import type { ActName } from '../../../life/acts'

export type Mote = 'sleep' | 'spark' | 'drop' | 'petal' | 'light' | 'puff'

// What each of them likes best when nobody asks
const OWN: Record<string, ActName> = {
  brinepup: 'splash', cairnlet: 'rest', lampinch: 'glow', cinderkid: 'box', kitelet: 'twirl', hopfuse: 'dash', nudibrat: 'snicker', thimbloom: 'sing', erminkle: 'scan', mopewing: 'sleep',
}
const USUAL: Record<Role, ActName> = { Tanker: 'rest', Combat: 'box', Support: 'sing' }

export const pastimeOf = (sprite: string, role: Role) => OWN[sprite] ?? USUAL[role]

// What flies about while it does that
export const MOTES: Partial<Record<ActName, Mote>> = {
  splash: 'drop', box: 'spark', dash: 'spark', bounce: 'spark', sing: 'petal', glow: 'light', twirl: 'puff', puff: 'puff', sleep: 'sleep', slumber: 'sleep',
}
