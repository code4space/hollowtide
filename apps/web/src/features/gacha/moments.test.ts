import { expect, it } from 'vitest'
import type { EncounterView, ThrowResult } from '@hollowtide/contracts'
import { species } from '../../test/fixtures'
import { cueFor, guestOf, tempoFor, type Moment } from './moments'

const guest = (id: string): EncounterView => ({ id, species, failedThrows: 0, chances: { reed: 40, shell: 60, pearl: 80, moon: 100 } })
const result = (caught: boolean) => ({ caught }) as ThrowResult

it('hides the guest until it steps out', () => {
  expect(guestOf({ phase: 'searching' }, guest('new'))).toBeNull()
  expect(guestOf({ phase: 'stirring', encounter: guest('new'), lasts: 1 }, guest('new'))).toBeNull()
  expect(guestOf({ phase: 'quiet' }, guest('new'))?.id).toBe('new')
})

it('keeps a caught guest on stage and lets a refused one stay', () => {
  const caught: Moment = { phase: 'result', encounter: guest('a'), charm: 'reed', result: result(true) }
  expect(guestOf(caught, null)?.id).toBe('a')
  expect(cueFor(caught, null).kind).toBe('friends')
  expect(cueFor({ ...caught, result: result(false) }, guest('a')).kind).toBe('refused')
})

it('beats the same way before every answer', () => {
  const throwing: Moment = { phase: 'throwing', encounter: guest('a'), charm: 'moon', beat: 2, lasts: 330 }
  expect(cueFor(throwing, null)).toEqual({ kind: 'bond', guest: expect.objectContaining({ id: 'a' }), charm: 'moon', beat: 2, lasts: 330 })
})

it('hurries after the first time', () => {
  const [first, again] = [tempoFor(0), tempoFor(1)]
  expect(again.search + again.arrive).toBeLessThan(1000)
  expect(again.arrive).toBeLessThan(first.arrive)
  expect(tempoFor(70)).toBe(again)
})
