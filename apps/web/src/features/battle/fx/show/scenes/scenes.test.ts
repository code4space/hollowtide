import { describe, expect, it, vi } from 'vitest'
import { ROSTER } from '../../../../../../../api/src/content/roster'
import { ultimateOf } from '../../../../../../../api/src/content/skills'
import { createPool } from '../../particles'
import type { Body, Cast } from '../cast'
import { Kit } from '../kit'
import PIECES from '../props.json'
import { LONGEST, RISE, STRIKE } from '../scene'
import { sceneOf, STAGED_ULTIMATES } from './index'

const asked = new Set<string>()
vi.mock('../props', () => ({ pieceOf: (name: string) => { asked.add(name); return null }, loadProps: async () => {}, sizeOf: () => ({ w: 40, h: 40 }) }))

const ULTIMATES = [...new Set(ROSTER.map(({ kit }) => ultimateOf({ kit }).id))].sort()
// Notes what is drawn, and rejects what cannot be drawn
function paper() {
  const calls: number[][] = []
  const note = (...values: unknown[]) => {
    const numbers = values.filter((value) => typeof value === 'number')
    if (!numbers.every(Number.isFinite)) throw new Error(`Drawn at ${numbers.join()}`)
    calls.push(numbers)
  }
  const context = new Proxy({ globalAlpha: 1, fillStyle: '', globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
    get: (own, key: string) => (key in own ? own[key] : note),
    set: (own, key: string, value) => { own[key] = value; return true },
  })
  return { context: context as unknown as CanvasRenderingContext2D, calls }
}

const body = (id: string, side: 0 | 1, x: number, feet: number): Body => ({ id, side, x, feet, y: feet - 34, top: feet - 70, w: 60, h: 70, sprite: 'brinepup' })
function castAt(side: 0 | 1, wide: boolean, alone = false): Cast {
  const row = (own: 0 | 1) => [0, 1, 2].slice(0, alone ? 1 : 3).map((i) => body(`${own}${i}`, own, (own === 0 || !wide ? 50 : 300) + i * 70, own === 0 && !wide ? 260 : 150 + i * 4))
  const [team, foes] = [row(side), row(side === 0 ? 1 : 0)]
  const middle = (all: Body[]) => ({ ...all[0]!, id: 'middle', x: all.reduce((sum, { x }) => sum + x, 0) / all.length, w: 60 + 70 * (all.length - 1) })
  return { me: team[0]!, target: foes[0]!, team, foes, teamMid: middle(team), foeMid: middle(foes), ahead: side === 0 ? 1 : -1, wide, width: wide ? 520 : 200, height: wide ? 220 : 340, sheetOf: () => undefined }
}

describe('ultimates', () => {
  it('stages every ultimate the server knows, each in its own way', () => {
    expect([...STAGED_ULTIMATES].sort()).toEqual(ULTIMATES)
  })

  it.each(STAGED_ULTIMATES)('keeps %s short enough to enjoy again', (id) => {
    const { rise, strike } = sceneOf(id)
    expect(rise).toBeGreaterThanOrEqual(RISE.least)
    expect(rise).toBeLessThanOrEqual(RISE.most)
    expect(strike).toBeLessThanOrEqual(STRIKE.most)
    expect(rise + strike).toBeLessThanOrEqual(LONGEST)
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
