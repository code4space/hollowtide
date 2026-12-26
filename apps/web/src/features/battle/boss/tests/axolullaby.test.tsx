import { render, renderHook, act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BattleView } from '@hollowtide/contracts'
import type { Dive } from '../../../../../tools/deep/fight'
import { viewOf } from '../../../../../tools/deep/fight'
import { giantOf, lanternsOf, LIGHTS, litIn, pairsLit } from '../axolullaby/lamps'
import { LullProps } from '../axolullaby/LullProps'
import { useStep } from '../axolullaby/useStep'
import { foesOf, lookOf, poseOf } from '../figure'
import { bossLayout } from '../layout'
import { paintLights } from '../lights'
import { SHOWS } from '../registry'
import { at, sceneWith } from './fight'

const LULLABY: Dive = { id: 'axolullaby' }
const show = SHOWS.axolullaby!
const giant = giantOf(show)
const withLamps = (battle: BattleView, value: number): BattleView => ({ ...battle, boss: { ...battle.boss!, gauge: { ...battle.boss!.gauge!, value } } })
const leadLook = (battle: BattleView, wide = true) => lookOf(battle, foesOf(battle)[0]!, wide)
const PHASES = [1, 2, 3] as const
const battles = Object.fromEntries(PHASES.map((phase) => [phase, viewOf(at(LULLABY, phase))])) as Record<(typeof PHASES)[number], BattleView>

describe('its lamps', () => {
  it.each(PHASES)('are the number of the rule in phase %i, a pair for each', (phase) => {
    const { max } = battles[phase].boss!.gauge!
    const hanging = Object.keys(show.sheets[giant.sheet(leadLook(battles[phase]))]!.frames.idle0!).filter((spot) => spot.startsWith('lamp'))
    expect(hanging).toHaveLength(max * 2)
    for (let value = 0; value <= max; value++) expect(litIn({ battle: withLamps(battles[phase], value) }, 'idle')).toEqual([...hanging].sort().slice(0, value * 2))
  })

  it('hang in every picture it has', () => {
    for (const [name, { frames }] of Object.entries(show.sheets).filter(([sheet]) => sheet !== 'tail')) {
      const lost = name === 'late' || name === 'end'
      for (const [frame, spots] of Object.entries(frames)) expect(Object.keys(spots).filter((spot) => spot.startsWith('lamp')), `${name} ${frame}`).toHaveLength(lost ? 4 : 6)
    }
  })

  it.each([[375, 470, 2], [375, 470, 1], [360, 440, 3], [390, 480, 3], [412, 540, 2.625], [430, 560, 3], [768, 640, 1], [812, 210, 1], [1440, 640, 1]])('are all in sight on a stage of %i by %i at density %i', (width, height, density) => {
    for (const phase of PHASES) {
      const battle = battles[phase]
      const [lead] = foesOf(battle)
      const home = bossLayout(show, battle, width, height, density)[lead!.id]!
      const { lanterns } = lanternsOf(show, { look: leadLook(battle, width >= 640), pose: 'idle', step: 0, home })
      const glass = LIGHTS.radius * home.scale
      for (const { spot, x } of lanterns) {
        expect(x - glass, `${phase} ${spot}`).toBeGreaterThanOrEqual(0)
        expect(x + glass, `${phase} ${spot}`).toBeLessThanOrEqual(width)
      }
    }
  })

  it('go on one after another as it wakes, and out again but for one', () => {
    const look = leadLook(battles[1])
    expect([0, 300, 900, 5000].map((ms) => LIGHTS.lit(look, 'lights', ms).length)).toEqual([0, 1, 3, 6])
    expect([0, 500, 1500, Infinity].map((ms) => LIGHTS.lit(look, 'sleep', ms).length)).toEqual([4, 3, 1, 1])
  })

  it('sound different when one goes on and when one goes out', () => {
    const [two, three] = [2, 3].map((value) => withLamps(battles[1], value)) as [BattleView, BattleView]
    expect(show.hears!(two, three)).toEqual([{ name: 'lullLampOn' }])
    expect(show.hears!(three, two)).toEqual([{ name: 'lullLampOut' }])
  })

  it('are heard in a real fight', () => {
    const { frames } = sceneWith(at(LULLABY), 'boss')
    const moves = frames.filter(({ sounds }) => sounds?.some(({ name }) => name === 'lullLampOn' || name === 'lullLampOut'))
    expect(moves.length).toBeGreaterThan(0)
    for (const { battle } of moves) expect(pairsLit(battle)).toBeLessThanOrEqual(battle.boss!.gauge!.max)
  })
})

describe('light on the giant', () => {
  const [SIZE, GLASS, SKIN] = [9, [60, 90, 130], [200, 180, 220]]
  const lights = { ...LIGHTS, radius: 2, reach: 4 }
  function paint(under: number[], alpha = 255) {
    const data = Uint8ClampedArray.from(Array.from({ length: SIZE * SIZE }, () => [...under, alpha]).flat())
    paintLights({ getImageData: () => ({ data }), putImageData: () => undefined } as unknown as CanvasRenderingContext2D, lights, [[4, 4]], 0)
    const pixel = (x: number, y: number) => [...data.slice((y * SIZE + x) * 4, (y * SIZE + x) * 4 + 3)]
    return { heart: pixel(4, 4), beside: pixel(4, 1), corner: pixel(0, 0) }
  }

  it('turns glass to flame and only warms what is around it', () => {
    expect(LIGHTS.isGlass(...(GLASS as [number, number, number]))).toBe(true)
    const glass = paint(GLASS)
    expect(glass.heart[0]).toBeGreaterThan(240)
    expect(glass.corner).toEqual(GLASS)
    const skin = paint(SKIN)
    expect(skin.beside[0]).toBeGreaterThan(SKIN[0]!)
    expect(skin.beside[0]).toBeLessThan(255)
  })

  it('leaves the air to others', () => expect(paint(GLASS, 0).heart).toEqual(GLASS))
})

describe('what hangs around it', () => {
  const draw = (battle: BattleView, frame?: Parameters<typeof LullProps>[0]['frame'], [width, height] = [1440, 640]) =>
    render(<LullProps battle={battle} frame={frame} places={bossLayout(show, battle, width!, height!)} scale={3} wide={width! >= 640} still={false} />).container
  const count = (root: HTMLElement, name: string) => root.querySelectorAll(name).length

  it('puts a leaf under each of the team and a glow at each lit lamp', () => {
    const root = draw(withLamps(battles[1], 1))
    expect(count(root, '.lull-leaf')).toBe(battles[1].units.filter(({ side }) => side === 0).length)
    expect(count(root, '.lull-halo')).toBe(2)
    expect(count(root, '.lull-bubble')).toBe(0)
  })

  it('shows what the dream will say, and nothing once the dream is gone', () => {
    const battle = battles[2]
    expect(draw(battle).querySelector('.lull-bubble')!.textContent === '?' || draw(battle).querySelector('.lull-bubble img')).toBeTruthy()
    const [, dream] = foesOf(battle)
    const without = { ...battle, units: battle.units.map((unit) => (unit.id === dream!.id ? { ...unit, hp: 0 } : unit)) }
    expect(count(draw(without), '.lull-bubble')).toBe(0)
  })

  it('makes your own lids heavy while it yawns, shuts them, and lets go', () => {
    const { frames } = sceneWith(at(LULLABY), 'goodNight')
    const yawn = frames.find(({ battle }) => poseOf(show, giant, leadLook(battle)) === 'yawn')!
    const wayOf = (frame: (typeof frames)[number]) => draw(frame.battle, frame).querySelector('.lull-lids')?.getAttribute('data-way')
    const ways = (['ready', 'strike', 'impact'] as const).map((phase) => wayOf(frames.find(({ action }) => action?.skillId === 'goodNight' && action.phase === phase)!))
    expect(ways).toEqual(['heavy', 'closes', 'opens'])
    if (yawn) expect(wayOf(yawn)).toBe('heavy')
    expect(count(draw(battles[1]), '.lull-lids')).toBe(0)
  })
})

describe('the step of a film', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  const pose = { steps: ['a', 'b', 'c'], ms: 100, once: true } as const

  it('goes on with the pictures, stops at the last and starts anew with the next pose', () => {
    const { result, rerender } = renderHook(({ key }) => useStep(pose, key, false), { initialProps: { key: 'settle' } })
    expect(result.current).toBe(0)
    act(() => { vi.advanceTimersByTime(110) })
    expect(result.current).toBe(1)
    act(() => { vi.advanceTimersByTime(900) })
    expect(result.current).toBe(2)
    rerender({ key: 'rise' })
    expect(result.current).toBe(0)
  })

  it('is over at once for those who want no motion', () => expect(renderHook(() => useStep(pose, 'settle', true)).result.current).toBe(2))
})
