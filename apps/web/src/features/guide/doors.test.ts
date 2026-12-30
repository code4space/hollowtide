import { describe, expect, it } from 'vitest'
import { routes } from '../../app/router'
import { DOORS, doorOf, isOpen } from './doors'
import { EVERY_FEATURE, FEATURE_NEWS } from './features'

const pages = routes.find(({ children }) => children)!.children!.map(({ path }) => path!)

describe('the table of doors', () => {
  it('has an entry for every page, and none for pages that are gone', () => {
    expect(pages.filter((path) => !(path in DOORS))).toEqual([])
    expect(Object.keys(DOORS).filter((path) => !pages.includes(path))).toEqual([])
  })

  it.each([
    ['/', 'harbour'], ['/collection/c1', 'collection'], ['/almanac/12', 'almanac'], ['/duel/battle', 'duels'],
    ['/TOWER', 'tower'], ['/tower/', 'tower'], ['/battle', 'open'], ['/no/such/page', 'open'],
  ])('sends %s through the door "%s"', (path, door) => {
    expect(doorOf(path)).toBe(door)
  })

  it('opens only with its feature', () => {
    expect(isOpen('open', [])).toBe(true)
    expect(isOpen('tower', ['cove'])).toBe(false)
    expect(isOpen('tower', ['tower'])).toBe(true)
  })

  it('offers no feature a way to a page behind another door', () => {
    const astray = EVERY_FEATURE.filter((feature) => doorOf(FEATURE_NEWS[feature].to.split('?')[0]!) === 'open')
    expect(astray).toEqual([])
  })
})
