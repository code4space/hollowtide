import type { UnitView } from '@hollowtide/contracts'
import { describe, expect, it } from 'vitest'
import { conditionOf } from './condition'

const unit = (id: string, side: 0 | 1, hp: number, more: Partial<UnitView> = {}) => ({ id, side, hp, maxHp: 100, status: null, ...more }) as UnitView

describe('conditionOf', () => {
  it('tells who is tired and who has a friend in need', () => {
    const units = [unit('a', 0, 100), unit('b', 0, 20), unit('c', 1, 100), unit('d', 0, 0)]
    expect(units.map((one) => conditionOf({ units, winner: null }, one, 'idle').scene)).toEqual([
      { place: 'battle', tired: false, friendLow: true }, { place: 'battle', tired: true, friendLow: false },
      { place: 'battle', tired: false, friendLow: false }, { place: 'battle', tired: false, friendLow: true },
    ])
  })

  it('cheers or hangs its head once the last blow is over', () => {
    const units = [unit('a', 0, 40), unit('b', 1, 10), unit('c', 0, 0)]
    const after = { units, winner: 0 as const }
    expect(conditionOf(after, units[0]!, 'strike')).toMatchObject({ hold: 'struck', react: null })
    expect(conditionOf(after, units[0]!, 'idle')).toMatchObject({ hold: null, react: 'win', scene: { outcome: 'won' } })
    expect(conditionOf(after, units[1]!, 'idle')).toMatchObject({ react: 'lose', scene: { outcome: 'lost' } })
    expect(conditionOf(after, units[2]!, 'idle').react).toBeNull()
  })

  it('sleeps on until somebody hits it', () => {
    const asleep = unit('a', 0, 50, { status: { kind: 'sleep' } as UnitView['status'] })
    expect(conditionOf({ units: [asleep], winner: null }, asleep, 'idle').hold).toBe('slumber')
    expect(conditionOf({ units: [asleep], winner: null }, asleep, 'hurt').hold).toBe('reeling')
  })
})
