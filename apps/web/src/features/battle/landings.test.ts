import type { BattleEvent } from '@hollowtide/contracts'
import { describe, expect, it } from 'vitest'
import { makeBattle } from '../../test/fixtures'
import { buildFrames } from './timeline'

type Damage = Extract<BattleEvent, { t: 'damage' }>
const hit = (over: Partial<Damage> = {}): Damage => ({ t: 'damage', unit: 'foe', amount: 10, absorbed: 0, hp: 90, barrier: 0, effect: 'normal', crit: false, source: 'hit', ...over })
const move = (style: 'ranged' | 'area' = 'ranged', unit = 'hero') => ({ t: 'move', unit, id: 'brrr', name: 'Brrr', target: 'foe', style, element: 'frost' }) as const
const landingsOf = (events: BattleEvent[]) => buildFrames(makeBattle(), events).flatMap(({ show }) => (show?.phase === 'sketch' ? [show.blows!] : []))

describe('the picture of a skill', () => {
  it('knows whom it strikes, in the order of the numbers', () => {
    const [blows] = landingsOf([move('area'), hit(), hit({ unit: 'tank' }), hit()])
    expect(blows!.map(({ unit }) => unit)).toEqual(['foe', 'tank', 'foe'])
    expect(blows!.map(({ at }) => at)).toEqual([...blows!].map(({ at }) => at).sort((a, b) => a - b))
  })

  it('has its first blow exactly when the first number appears', () => {
    const frames = buildFrames(makeBattle(), [move(), hit()])
    const start = frames.findIndex(({ show }) => show?.phase === 'sketch')
    const number = frames.findIndex(({ popup }) => popup)
    const waits = frames.slice(start, number).reduce((sum, { duration }) => sum + duration, 0)
    expect(frames[start]!.show!.blows![0]!.at).toBeCloseTo(waits / 1000)
  })

  it('counts a miss, but not what burns or reflects by itself', () => {
    const [blows] = landingsOf([move(), { t: 'miss', unit: 'foe' }, hit({ unit: 'hero', source: 'thorns' })])
    expect(blows!.map(({ unit }) => unit)).toEqual(['foe'])
  })

  it('leaves the blows of the next move alone', () => {
    const [first, second] = landingsOf([move(), { t: 'condition', unit: 'foe', id: 'marked', turns: 3 }, move('ranged', 'tank'), hit({ unit: 'hero' })])
    expect(first).toEqual([])
    expect(second!.map(({ unit }) => unit)).toEqual(['hero'])
  })
})
