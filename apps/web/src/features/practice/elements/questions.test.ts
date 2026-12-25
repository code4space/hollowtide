import { describe, expect, it } from 'vitest'
import type { Element } from '@hollowtide/contracts'
import { fromApi } from '../../../test/realFights'
import { FACES, PAIRS, WHEEL } from './faces'
import { explain, isRight, makeQuiz, QUESTIONS } from './questions'

describe('the questions about elements', () => {
  it('have five foes, three answers each, and one of them right', () => {
    for (let round = 0; round < 200; round += 1) {
      const quiz = makeQuiz()
      expect(quiz).toHaveLength(QUESTIONS)
      expect(new Set(quiz.map(({ foe }) => foe.name)).size).toBe(QUESTIONS)
      for (const question of quiz) {
        expect(new Set(question.options.map(({ name }) => name)).size).toBe(3)
        expect(question.options.filter((face) => isRight(question, face))).toHaveLength(1)
        for (const face of question.options) expect(explain(question, face)).toMatch(/^[A-Z].*\.$/)
      }
    }
  })

  it('explain the miss with the element that would have worked', () => {
    const question = { foe: FACES.ember, options: [FACES.bloom, FACES.tide] }
    expect(explain(question, FACES.bloom)).toBe('Ember beats Bloom, so that only tickles. Tide beats Ember.')
    expect(explain(question, FACES.tide)).toBe('Tide beats Ember. Half as much again.')
  })

  it('show Familiars with the elements they really have', async () => {
    const { speciesNamed } = await fromApi<{ speciesNamed: (name: string) => { elements: Element[] } }>('content/species.ts')
    for (const { name, elements } of [...Object.values(FACES), ...PAIRS]) expect([...speciesNamed(name).elements].sort(), name).toEqual([...elements].sort())
    expect([...WHEEL].sort()).toEqual(Object.keys(FACES).sort())
  })
})
