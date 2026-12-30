import { describe, expect, it } from 'vitest'
import { passageBetween } from './passage'

describe('the way between two pages', () => {
  it.each([
    ['/', '/practice', 'on'],
    ['/practice', '/practice/elements', 'on'],
    ['/practice/elements', '/practice', 'back'],
    ['/journal', '/', 'back'],
    ['/journal', '/collection', 'on'],
    ['/login', '/', 'on'],
    ['/battle', '/adventure', 'back'],
  ])('leads from %s to %s: %s', (from, to, way) => expect(passageBetween(from, to, false)).toBe(way))

  it('turns around for the back button of the browser', () => {
    expect(passageBetween('/collection', '/journal', true)).toBe('back')
    expect(passageBetween('/', '/journal', true)).toBe('on')
  })

  it('stays calm between pages of one book, and before a fight', () => {
    expect(passageBetween('/collection/a', '/collection/b', false)).toBeNull()
    expect(passageBetween('/adventure', '/battle', false)).toBeNull()
    expect(passageBetween('/journal', '/journal', false)).toBeNull()
  })
})
