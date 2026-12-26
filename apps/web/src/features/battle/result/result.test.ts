import { describe, expect, it } from 'vitest'
import type { BattleRewards, BattleView, SleeperStage, UnitSummary } from '@hollowtide/contracts'
import { makeBattle, makeUnit } from '../../../test/fixtures'
import { lessonOf } from './lesson'
import { nextStep } from './nextStep'
import { titlesOf } from './titles'
import { outcomeOf, victorsOf } from './victors'

const feats = (name: string, patch: Partial<UnitSummary> = {}): UnitSummary => ({
  name, sprite: 'cinderkid', element: 'ember', dealt: 0, taken: 0, healed: 0, shielded: 0, knockouts: 0, fainted: false, ...patch,
})
const rewards = (patch: Partial<BattleRewards> = {}): BattleRewards => ({
  balances: {}, trainerExp: 0, creatures: [], exiled: null, story: [], summary: [], stirring: [], ...patch,
})

describe('nextStep below the islands', () => {
  const sleeper: SleeperStage = { id: 'harrowhull', depth: 2, restless: false, gates: [], phaseName: '', marks: [], ghost: null, row: null, next: null }
  const { boss } = makeBattle({ boss: { name: 'Harrowhull', sleeper } as BattleView['boss'] })
  const fight = { mode: 'deep', boss } as const
  it('leads back to where it sleeps', () => {
    expect(nextStep(fight, true).to).toBe('/deep#harrowhull')
  })
  it('leads whoever lost straight to the team, at the same depth', () => {
    expect(nextStep(fight, false)).toMatchObject({ to: '/deep/harrowhull?dive=2', label: 'Change team' })
    const turning = { mode: 'deep', boss: { ...boss!, sleeper: { ...sleeper, restless: true } } } as const
    expect(nextStep(turning, false).to).toBe('/deep/harrowhull?dive=restless')
  })
})

describe('titlesOf', () => {
  it('honours a different deed of each creature', () => {
    const team = [feats('A', { dealt: 90, taken: 50, knockouts: 2 }), feats('B', { dealt: 10, healed: 40 }), feats('C', { shielded: 30, taken: 20 })]
    expect(titlesOf(team)).toEqual(['Hit the hardest', 'Healed the most', 'Shielded the most'])
  })

  it('falls back to what is left to say', () => {
    const team = [feats('A', { dealt: 90, taken: 80 }), feats('B', { dealt: 60, knockouts: 1 }), feats('C', { fainted: true }), feats('D')]
    expect(titlesOf(team)).toEqual(['Hit the hardest', 'Felled a foe', 'Gave everything', 'Stood to the end'])
  })

  it('gives a lone creature no comparison', () => {
    expect(titlesOf([feats('A', { dealt: 90, knockouts: 3 })])).toEqual(['Felled 3 foes'])
  })
})

describe('victorsOf', () => {
  const twins = [makeUnit('a0', 0, { name: 'Twin' }), makeUnit('a1', 0, { name: 'Twin' }), makeUnit('b0', 1)]
  const growth = (id: string, expGained: number) => ({ id, name: 'Twin', expGained, levelBefore: 1, levelAfter: 1, affinity: 0, rankUp: null })

  it('keeps two of a kind apart', () => {
    const battle = makeBattle({ units: twins, winner: 0, rewards: rewards({ creatures: [growth('c1', 5), growth('c2', 9)], summary: [feats('Twin', { dealt: 4 }), feats('Twin', { dealt: 8 }), feats('b0')] }) })
    expect(victorsOf(battle).map((victor) => [victor.growth?.id, victor.feats?.dealt, victor.title])).toEqual([['c1', 4, 'Stood to the end'], ['c2', 8, 'Hit the hardest']])
  })

  it('marks who was exiled and copes without rewards', () => {
    const lost = makeBattle({ units: twins, winner: 1, rewards: rewards({ creatures: [growth('c1', 0)], exiled: { id: 'c2', name: 'Twin' } }) })
    expect(victorsOf(lost).map(({ exiled }) => exiled)).toEqual([false, true])
    expect(victorsOf(makeBattle({ units: twins }))[0]).toMatchObject({ feats: null, growth: null, title: null, exiled: false })
  })
})

it('sums up how close it was', () => {
  const units = [makeUnit('hero', 0, { hp: 0 }), makeUnit('b0', 1, { hp: 0 }), makeUnit('b1', 1)]
  expect(outcomeOf(makeBattle({ units, round: 6, winner: 1 }))).toBe('1 of 2 foes felled in 6 rounds')
  expect(outcomeOf(makeBattle({ units, round: 1, winner: 0 }))).toBe('Won in 1 round')
  expect(outcomeOf(makeBattle({ units: [makeUnit('hero', 0), makeUnit('Bellkeeper', 1, { boss: true })], round: 9, winner: 0 }))).toBe('Bellkeeper beaten in 9 rounds')
})

describe('lessonOf', () => {
  const hero = makeUnit('Hero', 0, { hp: 0 })
  const foe = makeUnit('Foe', 1, { weakTo: ['tide'] })
  const lost = (patch: object = {}) => makeBattle({ units: [hero, foe], winner: 1, ...patch })

  it('says nothing after a victory or a draw', () => {
    expect(lessonOf(lost({ winner: 0 }))).toBeNull()
    expect(lessonOf(lost({ winner: null }))).toBeNull()
  })

  it('names an element the team lacked', () => {
    expect(lessonOf(lost())).toEqual({ text: 'Foe is weak to Tide. Nobody in your team could use that.', elements: ['tide'], practice: 'elements' })
  })

  it('names who could have used a weakness', () => {
    const expert = makeUnit('Wave', 0, { elements: ['tide'], hp: 0 })
    expect(lessonOf(lost({ units: [hero, expert, foe] }))?.text).toBe('Foe is weak to Tide, and Wave can use it.')
  })

  it('points at the one who took most of it', () => {
    const wave = makeUnit('Wave', 0, { elements: ['tide'], hp: 0 })
    const summary = [feats('Hero', { taken: 80 }), feats('Wave', { taken: 20, healed: 5 }), feats('Foe')]
    expect(lessonOf(lost({ units: [hero, wave, foe], rewards: rewards({ summary }) }))?.text).toContain('Hero took 80% of the damage')
  })

  it('mentions a full wave and commands that were never given', () => {
    const wave = makeUnit('Wave', 0, { elements: ['tide'], hp: 0 })
    const captain = (resolve: number) => ({ resolve, most: 5, commands: [], spoken: false })
    expect(lessonOf(lost({ momentum: [100, 0] }))).toMatchObject({ practice: 'ultimates' })
    expect(lessonOf(lost({ units: [hero, wave, foe], captain: captain(5) }))).toMatchObject({ practice: 'captain', text: expect.stringContaining('5 Resolve') })
    expect(lessonOf(lost({ units: [hero, wave, foe], captain: captain(1) }))).toMatchObject({ practice: 'elements' })
  })

  it('explains the countdown of a Warden first', () => {
    const warden = { ...foe, boss: true }
    const boss = { name: 'Bell', rule: '', phase: 1 as const, notice: '', gauge: null, omen: null }
    expect(lessonOf(lost({ units: [hero, warden], boss }))?.text).toContain("Break Foe's Guard")
  })
})
