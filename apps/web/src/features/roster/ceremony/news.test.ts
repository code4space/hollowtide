import { describe, expect, it } from 'vitest'
import type { SkillView } from '@hollowtide/contracts'
import { creature } from '../../../test/fixtures'
import { cuesOf, type Cue } from './cues'
import { LOOKS } from '../../../stage/looks'
import { gainsOf, newsOf } from './news'
import { SWAPS } from './timeline'

const skill = (id: string, slot: SkillView['slot'], description = 'A hit'): SkillView => ({ ...creature.skills[0]!, id, slot, name: id, description })
const old = { ...creature, skills: [skill('headlong', 'knack'), skill('kindle', 'element'), skill('stoke', 'signature')] }

describe('what the ceremony tells', () => {
  it('nothing when nothing changed', () => {
    expect(newsOf(old, { creature: old })).toEqual([])
  })

  it('the abilities first, then trait and role gift', () => {
    const next = {
      ...old,
      species: { ...old.species, role: 'Tanker' as const },
      skills: [skill('headlong', 'knack'), skill('scree', 'element'), skill('stoke', 'signature', 'A hit that burns')],
      trait: { name: 'Swagger', description: 'Slips.' }, passive: { name: 'Bulwark', description: 'Holds.' },
    }
    expect(newsOf(old, { creature: next }).map(({ kind, fate, name }) => [kind, fate, name])).toEqual([
      ['Element', 'new', 'scree'], ['Signature', 'grown', 'stoke'], ['Trait', 'new', 'Swagger'], ['Tanker gift', 'new', 'Bulwark'],
    ])
  })

  it('a new ultimate, before trait and role gift', () => {
    const next = { ...old, ultimate: { ...old.ultimate, id: 'dawn', name: 'Dawn' }, trait: { name: 'Swagger', description: 'Slips.' } }
    expect(newsOf(old, { creature: next }).map(({ kind, name }) => [kind, name])).toEqual([['Ultimate', 'Dawn'], ['Trait', 'Swagger']])
  })

  it('what the body gained', () => {
    const from = { species: old.species, stats: { hp: 100, atk: 80, def: 70, spd: 75 }, power: 1 }
    expect(gainsOf({ from, creature: old }).map(({ gain }) => gain)).toEqual([20, 0, -10, 0])
  })
})

describe('what is heard', () => {
  it('has a voice for every element and a step for every change of shape', () => {
    for (const look of Object.values(LOOKS)) {
      const cues = cuesOf({ sprite: 'cairnox', look, news: 3, great: false, calm: false, begins: 0 })
      const named = (name: string) => cues.filter((cue: Cue) => 'sound' in cue && cue.sound === name)
      expect(named('step')).toHaveLength(SWAPS.length)
      expect(cues.filter((cue) => 'jingle' in cue)).toHaveLength(1)
      expect(cues.map(({ at }) => at)).toEqual(cues.map(({ at }) => at).toSorted((a, b) => a - b))
    }
  })
})
