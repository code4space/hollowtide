import { expect, it } from 'vitest'
import { makeBattle } from '../../../test/fixtures'
import { buildFrames } from '../timeline'
import { stageLayout } from './layout'
import { stagingOf } from './staging'

const strike = { t: 'move', unit: 'hero', id: 'attack', name: 'Attack', target: 'foe', style: 'melee', element: null } as const
const hurt = (unit: string, hp: number) => ({ t: 'damage', unit, amount: 9, absorbed: 0, hp, barrier: 0, effect: 'normal', crit: false, source: 'thorns' }) as const

const staged = (left: number) => {
  const battle = makeBattle()
  const places = stageLayout(1440, 650, battle.units)
  const frame = buildFrames(battle, [strike, hurt('foe', 50), hurt('hero', left)]).at(-1)!
  return stagingOf(frame.battle.units.find(({ id }) => id === 'hero')!, frame, places, 'beat', 'beside')
}

it('keeps an attacker out there while thorns sting it', () => {
  expect(staged(40).dx).toBeGreaterThan(100)
})

it('throws an attacker back home when thorns fell it', () => {
  expect(staged(0)).toMatchObject({ dx: 0, dy: 0, pose: 'hurt' })
})
