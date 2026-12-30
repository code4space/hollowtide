import { describe, expect, it, vi } from 'vitest'
import { ROSTER } from '../../../../../../../api/src/content/roster'
import { ultimateOf } from '../../../../../../../api/src/content/skills'
import { castAt, paper } from '../../../../../test/stage'
import { createPool } from '../../particles'
import { Kit } from '../kit'
import PIECES from '../props.json'
import { LONGEST, RISE, STRIKE } from '../scene'
import { sceneOf, STAGED_ULTIMATES } from './index'

const asked = new Set<string>()
vi.mock('../props', () => ({ pieceOf: (name: string) => { asked.add(name); return null }, loadProps: async () => {}, sizeOf: () => ({ w: 40, h: 40 }) }))

// Sleepers stage theirs in the frame of the boss
const ULTIMATES = [...new Set(ROSTER.filter(({ source }) => source !== 'sleeper' && source !== 'part').map(({ kit }) => ultimateOf({ kit }).id))].sort()
describe('ultimates', () => {
  it('stages every ultimate the server knows, each in its own way', () => {
    expect([...STAGED_ULTIMATES].sort()).toEqual(ULTIMATES)
  })

  it.each(STAGED_ULTIMATES)('keeps %s short enough to enjoy again', (id) => {
    const { rise, strike, lead = 0 } = sceneOf(id)
    expect(rise).toBeGreaterThanOrEqual(RISE.least)
    expect(rise).toBeLessThanOrEqual(RISE.most)
    expect(strike).toBeGreaterThanOrEqual(STRIKE.least)
    expect(strike).toBeLessThanOrEqual(STRIKE.most)
    expect(rise + strike + lead).toBeLessThanOrEqual(LONGEST)
  })

  it.each(STAGED_ULTIMATES)('draws %s from both sides, on wide and narrow stages, and cleans up', (id) => {
    const staged = sceneOf(id)
    for (const cast of [castAt(0, true), castAt(1, true), castAt(0, false), castAt(1, false, true)]) {
      const { context, calls } = paper()
      const kit = new Kit(cast, ['#111111', '#222222', '#333333'], createPool(), { shake: () => {}, flash: () => {} })
      const run = (seconds: number) => {
        for (let t = 0; t < seconds; t += 0.05) {
          kit.step(0.05)
          for (const layer of ['floor', 'back', 'front'] as const) kit.draw(context, layer)
        }
      }
      if (staged.onRise) kit.begin(staged.onRise)
      run(staged.rise / 1000)
      if (staged.onStrike) kit.begin(staged.onStrike)
      run(staged.strike / 1000)
      cast.foes.forEach((foe, i) => {
        kit.begin((s) => staged.onShot?.(s, foe, i + 1))
        run(0.15)
        kit.begin((s) => staged.onHit?.(s, foe, i + 1))
        run(0.3)
      })
      expect(calls.length).toBeGreaterThan(20)
      kit.end()
      run(0.4)
      expect(kit.over).toBe(true)
    }
    for (const name of asked) expect(Object.keys(PIECES)).toContain(name)
  })
})
