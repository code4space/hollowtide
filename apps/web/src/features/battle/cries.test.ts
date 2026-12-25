import { describe, expect, it } from 'vitest'
import type { BattleView, MoveStyle } from '@hollowtide/contracts'
import { criesOf } from './cries'
import type { Action } from './frame'

const battle = { units: [{ id: 'a', side: 0, sprite: 'tboy', look: { voice: true } }, { id: 'b', side: 1, sprite: 'slagmaw', look: null }] } as unknown as BattleView
const action = (patch: Partial<Action>): Action => ({ unit: 'a', name: '', skillId: null, style: 'melee', element: null, targets: ['b'], signature: false, phase: 'ready', ...patch })

describe('cries in a fight', () => {
  it('calls once when it winds up, louder for something special', () => {
    expect(criesOf({ battle, action: action({}) })).toEqual([{ form: 'tboy', call: 'attack', pan: -0.35, own: true }])
    expect(criesOf({ battle, action: action({ signature: true }) })[0]!.call).toBe('skill')
    expect(criesOf({ battle, action: action({ phase: 'strike' }) })).toEqual([])
  })

  it('stays silent for a potion or a guard', () => {
    for (const style of ['item', 'guard'] satisfies MoveStyle[]) expect(criesOf({ battle, action: action({ style }) })).toEqual([])
  })

  it('lets the one who is hit cry from its side', () => {
    expect(criesOf({ battle, hurt: 'b' })).toEqual([{ form: 'slagmaw', call: 'hurt', pan: 0.35, own: false }])
    expect(criesOf({ battle, hurt: 'nobody' })).toEqual([])
  })
})
