import { expect, it } from 'vitest'
import type { Element } from '@hollowtide/contracts'
import { fromApi } from '../test/realFights'
import { BEATS, beatenBy, factorOf } from './elements'

interface Rules { STRONG_AGAINST: Record<Element, Element[]>; effectiveness: (attack: Element, target: Element[]) => number }
const ALL = Object.keys(BEATS) as Element[]

it('knows the same table as the server', async () => {
  const { STRONG_AGAINST } = await fromApi<Rules>('content/elements.ts')
  expect(BEATS).toEqual(STRONG_AGAINST)
})

it('counts the same factor, also against two elements', async () => {
  const { effectiveness } = await fromApi<Rules>('content/elements.ts')
  for (const attack of ALL) {
    for (const first of ALL) {
      expect(factorOf(attack, [first])).toBeCloseTo(effectiveness(attack, [first]))
      for (const second of ALL) if (second !== first) expect(factorOf(attack, [first, second])).toBeCloseTo(effectiveness(attack, [first, second]))
    }
  }
})

it('gives everybody two to beat and two to fear', () => {
  for (const element of ALL) expect([BEATS[element].length, beatenBy(element).length]).toEqual([2, 2])
})
