import { afterEach, expect, it, vi } from 'vitest'
import { handTop } from './places'

afterEach(() => { document.body.innerHTML = '' })

it.each(['hand', 'calls'])('keeps a word about one card off its neighbours in the %s', (row) => {
  document.body.innerHTML = `<div class="${row}"><button></button></div><button id="alone"></button>`
  vi.spyOn(document.querySelector(`.${row}`)!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 600, 375, 150))
  expect(handTop(document.querySelector(`.${row} button`)!)).toBe(600)
  expect(handTop(document.querySelector('#alone')!)).toBeNull()
})
