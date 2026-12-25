import type { Element } from '@hollowtide/contracts'

// Copy of the server's table, a test compares them
export const BEATS: Record<Element, readonly [Element, Element]> = {
  tide: ['ember', 'spark'],
  ember: ['bloom', 'frost'],
  bloom: ['stone', 'venom'],
  gale: ['bloom', 'gloom'],
  stone: ['spark', 'lumen'],
  spark: ['gale', 'gloom'],
  frost: ['tide', 'stone'],
  venom: ['tide', 'gale'],
  gloom: ['ember', 'lumen'],
  lumen: ['venom', 'frost'],
}
export const WEAK = 1.5
export const RESIST = 0.67

const ALL = Object.keys(BEATS) as Element[]

export const beats = (attack: Element, other: Element) => BEATS[attack].includes(other)
export const beatenBy = (element: Element) => ALL.filter((other) => beats(other, element))

export const factorOf = (attack: Element, defender: readonly Element[]) =>
  defender.reduce((total, element) => (beats(attack, element) ? total * WEAK : beats(element, attack) ? total * RESIST : total), 1)

export type Effect = 'weak' | 'normal' | 'resist'
export function effectOf(attack: Element, defender: readonly Element[]): Effect {
  const factor = factorOf(attack, defender)
  return factor > 1.05 ? 'weak' : factor < 0.95 ? 'resist' : 'normal'
}

export const capital = (word: string) => word[0]!.toUpperCase() + word.slice(1)
