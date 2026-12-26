import { expect, it } from 'vitest'
import { Drill } from './Drill'

const pass = (drill: Drill, ms: number) => { for (let at = 0; at < ms; at += 50) drill.step(50) }

it('waits on the light for as long as it takes', () => {
  const drill = new Drill('touch')
  expect(drill.press()).toBe(false)
  expect(drill.say).toBe('early')
  pass(drill, 60_000)
  expect(drill).toMatchObject({ say: 'now', t: drill.ring.meets, over: false })
  expect(drill.press()).toBe(true)
  expect(drill.say).toBe('well')
  pass(drill, 2000)
  expect(drill.over).toBe(true)
})

it('asks again when a long ring is let go too soon', () => {
  const drill = new Drill('hold')
  pass(drill, 5000)
  drill.press()
  expect(drill.say).toBe('holding')
  pass(drill, 300)
  expect(drill.release()).toBe(false)
  expect(drill.say).toBe('short')
  pass(drill, 2000)
  expect(drill.say).toBe('now')
  drill.press()
  // Nobody can hold too long here
  pass(drill, 9000)
  expect(drill.say).toBe('letGo')
  expect(drill.release()).toBe(true)
  expect(drill.say).toBe('well')
})

it('asks nobody to hold who can only click', () => {
  const drill = new Drill('hold')
  pass(drill, 5000)
  expect(drill.press(true)).toBe(true)
  expect(drill.say).toBe('well')
})
