import { expect, it } from 'vitest'
import { outlookOf } from './outlook'

it('names each kind of foe once, and nobody when nobody is known', () => {
  expect(outlookOf({ title: 'There', kinds: [['stone', 'gale'], ['ember'], [], ['ember']] })).toEqual({ foes: 'stone.gale,ember', rule: undefined })
  expect(outlookOf(undefined, 'even')).toEqual({ foes: undefined, rule: 'even' })
  expect(outlookOf({ title: 'There', kinds: [] }).foes).toBeUndefined()
})
