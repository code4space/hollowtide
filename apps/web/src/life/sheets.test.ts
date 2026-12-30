import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { borrow, shelfState } from './sheets'

let broken: Set<string>
let asked: string[]
beforeEach(() => {
  broken = new Set()
  asked = []
  vi.stubGlobal('Image', class {
    src = ''
    decode = async () => {
      asked.push(this.src)
      if (broken.has(this.src.split('/').at(-1)!)) throw new Error('No such picture')
    }
  })
})
afterEach(() => vi.unstubAllGlobals())

it('keeps a creature for the next screen once all of it has come', async () => {
  const loan = borrow('kept')
  await loan.sheets.loaded
  loan.giveBack()
  const count = asked.length
  expect(borrow('kept').sheets).toBe(loan.sheets)
  expect(asked).toHaveLength(count)
})

it('asks again for a picture that got lost on the way', async () => {
  broken.add('life.png')
  const loan = borrow('halved', { accessory: true })
  await loan.sheets.loaded
  expect([loan.sheets.ready, loan.sheets.lively, loan.sheets.complete]).toEqual([true, false, false])
  loan.giveBack()
  broken.clear()
  const again = borrow('halved', { accessory: true })
  await again.sheets.loaded
  expect(again.sheets.lively).toBe(true)
  expect(shelfState().kept).toBeGreaterThan(0)
})
