import { describe, expect, it } from 'vitest'
import type { SkillView } from '@hollowtide/contracts'
import { creature, player } from '../../../test/fixtures'
import { fateOf, giftChanges, pricesOf, statChange } from './compare'

const skill = (slot: SkillView['slot'], name: string, description: string): SkillView => ({ ...creature.skills[0]!, id: name, slot, name, description })
const before = { trait: creature.trait, ultimate: creature.ultimate, passive: creature.passive, skills: [skill('knack', 'Whistle', 'Calls.'), skill('element', 'Kindle', 'Burns.'), skill('signature', 'Draught', 'Heals.')] }

describe('the comparison', () => {
  it('names gains and losses', () => {
    expect(statChange({ hp: 100, atk: 50, def: 40, spd: 30 }, { hp: 90, atk: 70, def: 40, spd: 31 })).toEqual([
      { stat: 'hp', before: 100, after: 90, gain: -10 }, { stat: 'atk', before: 50, after: 70, gain: 20 },
      { stat: 'def', before: 40, after: 40, gain: 0 }, { stat: 'spd', before: 30, after: 31, gain: 1 },
    ])
  })

  it('tells a new gift from a grown one', () => {
    const gift = { name: 'Whistle', description: 'Calls.' }
    expect(fateOf(gift, gift)).toBe('same')
    expect(fateOf(gift, { ...gift, description: 'Calls louder.' })).toBe('grown')
    expect(fateOf(gift, { name: 'Roar', description: 'Calls.' })).toBe('new')
    expect(fateOf(undefined, gift)).toBe('new')
  })

  it('compares every gift in order, and the gift of a role only when it is another', () => {
    const next = {
      stats: creature.stats, role: 'Combat' as const, trait: creature.trait, passive: creature.passive,
      knack: { name: 'Roar', description: 'Frightens.' }, element: { name: 'Kindle', description: 'Burns.' }, signature: { name: 'Draught', description: 'Heals more.' }, ultimate: { name: 'Supernova', description: 'A huge strike.' },
    }
    const told = (changes: typeof next) => giftChanges(before, changes).map(({ kind, fate }) => `${kind} ${fate}`)
    expect(told(next)).toEqual(['Knack new', 'Element same', 'Signature grown', 'Ultimate new', 'Trait same'])
    expect(told({ ...next, passive: { name: 'Hard Skin', description: 'Takes less.' } }).at(-1)).toBe('Role gift new')
  })

  it('lists only what is spent, with what stays in the bag', () => {
    const needs = [
      { kind: 'level' as const, text: '', known: true, met: true, progress: 16, target: 16, cost: null },
      { kind: 'dust' as const, text: '', known: true, met: true, progress: 100, target: 100, cost: 'dust' as const },
    ]
    expect(pricesOf({ needs }, player.balances)).toEqual([{ resource: 'dust', amount: 100, left: 200 }])
    expect(pricesOf({ needs }, undefined)).toEqual([{ resource: 'dust', amount: 100, left: null }])
  })
})
