import { beforeAll, describe, expect, it } from 'vitest'
import type { PracticeId } from '@hollowtide/contracts'
import { loadFights } from '../../../test/realFights'
import { attend, obedient, sensible, stubborn, wayward } from '../../../test/students'
import { scriptOf } from './scripts'
import type { Place } from './types'

// Every fight here is played by the engine of the server
const FIGHTS: PracticeId[] = ['turns', 'elements', 'together', 'ultimates', 'captain']
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
const WORDS = 20
const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length

function dice(seed: number) {
  let at = seed
  return () => {
    at = (at * 16807) % 2147483647
    return at / 2147483647
  }
}
const unitsAt = (at?: Place) => (at && 'unit' in at ? [at.unit] : at?.on === 'card' && at.target ? [at.target] : [])

let start: Awaited<ReturnType<typeof loadFights>>
beforeAll(async () => { start = await loadFights() }, 30_000)

describe.each(FIGHTS)('the lesson "%s"', (id) => {
  const script = scriptOf(id)!

  it('is won and learned by whoever does as told', () => {
    for (const seed of SEEDS) {
      const { battle, state } = attend(id, start(id, seed), obedient)
      expect(battle.winner, `seed ${seed}`).toBe(0)
      expect(state.done.length, `seed ${seed}: ${state.done}`).toBe(script.steps.length)
    }
  })

  it('copes with whoever does as they like', () => {
    for (const seed of SEEDS) {
      for (const student of [stubborn, sensible, wayward(dice(seed))]) {
        const { battle, moves, state } = attend(id, start(id, seed), student)
        expect(battle.winner, `seed ${seed} after ${moves} moves`).not.toBeNull()
        expect(new Set(state.done).size).toBe(state.done.length)
      }
    }
  })

  it('says little at a time, and nothing twice in a row', () => {
    for (const seed of SEEDS) {
      for (const student of [obedient, wayward(dice(seed))]) {
        const { said } = attend(id, start(id, seed), student)
        for (const { title, text } of said) {
          expect(wordsIn(text), text).toBeLessThanOrEqual(WORDS)
          expect(`${title} ${text}`).not.toMatch(/\u2014|undefined|NaN|null|\[object/)
        }
        const answers = said.filter(({ kind }) => kind === 'reply').map(({ title, text }) => `${title} ${text}`)
        expect(answers.some((one, index) => one === answers[index + 1])).toBe(false)
      }
    }
  })

  it('points only at what is there', () => {
    for (const seed of SEEDS) {
      const { said } = attend(id, start(id, seed), wayward(dice(seed + 100)))
      for (const { at, kind, battle, title } of said) {
        const standing = battle.units.filter(({ hp }) => hp > 0).map((unit) => unit.id)
        if (kind !== 'reply') for (const unit of unitsAt(at)) expect(standing, title).toContain(unit)
        if (at?.on === 'command') expect(battle.captain?.commands.map((command) => command.id)).toContain(at.command)
      }
    }
  })
})

it('answers with the numbers of the fight', () => {
  const { said } = attend('turns', start('turns', 3), obedient)
  const first = said.find(({ title }) => / damage$/.test(title))!
  const foe = first.battle.units.find(({ side }) => side === 1)!
  expect(Number.parseInt(first.title)).toBe(foe.maxHp - foe.hp)
})
