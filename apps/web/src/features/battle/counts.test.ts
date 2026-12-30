import type { BattleEvent, BattleView, ConditionId, UnitView } from '@hollowtide/contracts'
import { describe, expect, it } from 'vitest'
import { makeBattle, makeUnit } from '../../test/fixtures'
import { buildFrames } from './timeline'

type Condition = UnitView['conditions'][number]
const holds = (id: ConditionId, stock: number): Condition => ({ id, name: id, description: `Holds ${stock}`, turns: 0, good: true, stock })
const battleWith = (...conditions: Condition[]) => makeBattle({ units: [makeUnit('hero', 0, { conditions }), makeUnit('foe', 1), makeUnit('tank', 1)] })
const gains = (id: ConditionId): BattleEvent => ({ t: 'condition', unit: 'hero', id, turns: 0 })
const moves = (unit: string): BattleEvent => ({ t: 'move', unit, id: 'quickNotes', name: 'Quick Notes', target: 'foe', style: 'melee', element: 'gale' })
const heldIn = (battle: BattleView) => battle.units[0]!.conditions.map(({ stock }) => stock)

describe('what a condition holds', () => {
  it('comes from the view of the server, together with its words', () => {
    const [frame] = buildFrames(battleWith(holds('clover', 1)), [gains('clover')], battleWith(holds('clover', 3)))
    expect(frame!.battle.units[0]!.conditions).toMatchObject([{ id: 'clover', stock: 3, description: 'Holds 3' }])
  })

  it('is not lost when a condition is renewed and gone by the end', () => {
    const [renewed, gone] = buildFrames(battleWith(holds('battery', 20)), [gains('battery'), { t: 'conditionEnd', unit: 'hero', id: 'battery' }], battleWith())
    expect(heldIn(renewed!.battle)).toEqual([20])
    expect(heldIn(gone!.battle)).toEqual([])
  })

  it('catches up without an event, once its owner has made its last move', () => {
    const frames = buildFrames(battleWith(holds('tune', 1)), [{ t: 'turn', unit: 'foe' }, { t: 'turn', unit: 'hero' }, moves('hero'), { t: 'turn', unit: 'tank' }], battleWith(holds('tune', 4)))
    expect(heldIn(frames[0]!.battle)).toEqual([1])
    expect(heldIn(frames[1]!.battle)).toEqual([1])
    expect(heldIn(frames.at(-1)!.battle)).toEqual([4])
  })
})
