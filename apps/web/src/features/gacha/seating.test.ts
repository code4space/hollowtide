import { expect, it } from 'vitest'
import { sameSeats, seated } from './seating'

const FIVE = ['a', 'b', 'c', 'd', 'e']
const plain = (seats: ReadonlyMap<string, number>) => Object.fromEntries(seats)

it('gives everybody a seat of their own', () => {
  const seats = seated(FIVE, 'e', new Map())
  expect(new Set(seats.values()).size).toBe(5)
  expect(seats.get('e')).toBe(0)
})

it('only moves the two who swap', () => {
  const before = seated(FIVE, 'e', new Map())
  const after = seated(FIVE, 'b', before)
  expect(after.get('b')).toBe(0)
  for (const id of ['a', 'c', 'd']) expect(after.get(id)).toBe(before.get(id))
  expect(after.get('e')).toBe(before.get('b'))
})

it('keeps the others where they are when one has left', () => {
  const before = seated(FIVE, 'e', new Map())
  const after = seated(['a', 'b', 'c', 'd'], 'd', before)
  expect(plain(after)).toEqual({ a: before.get('a'), b: before.get('b'), c: before.get('c'), d: 0 })
})

it('knows when nothing has changed', () => {
  const seats = seated(FIVE, 'e', new Map())
  expect(sameSeats(seats, seated(FIVE, 'e', seats))).toBe(true)
  expect(sameSeats(seats, seated(FIVE, 'a', seats))).toBe(false)
})
