import { describe, expect, it } from 'vitest'
import { stepsTo, warningFor } from './nodes'
import { node } from './testNodes'

describe('risk warning', () => {
  it('compares the fight with members that can still stand', () => {
    const fight = node('gate', { level: 7 })
    expect(warningFor(fight, [{ level: 4, health: 100 }])).toContain('well below')
    expect(warningFor(fight, [{ level: 5, health: 100 }])).toBeNull()
    expect(warningFor(fight, [{ level: 9, health: 30 }])).toContain('worn out')
    expect(warningFor(fight, [{ level: 6, health: 100 }, { level: 1, health: 0 }])).toBeNull()
    expect(warningFor(node('hut', { kind: 'camp', level: null }), [{ level: 1, health: 10 }])).toBeNull()
  })
})

describe('steps to a place', () => {
  const nodes = [node('a', { exits: ['b', 'fog'] }), node('b', { exits: ['a', 'c'] }), node('c', { kind: 'warden' })]
  it('counts places on the shortest known way', () => {
    expect(stepsTo(nodes, 'a', 'warden')).toBe(2)
    expect(stepsTo(nodes, 'c', 'warden')).toBe(0)
    expect(stepsTo(nodes, 'c', 'camp')).toBeNull()
    expect(stepsTo(nodes, 'nowhere', 'warden')).toBeNull()
  })
})
