import type { IntentView, QuirkView } from '@hollowtide/contracts'
import { act, render, renderHook, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeBattle, makeUnit } from '../../test/fixtures'
import type { Frame } from './frame'
import { HabitList } from './habits/HabitList'
import { AimedBy } from './stage/AimedBy'
import { HabitBadge } from './stage/HabitBadge'
import { HabitShouts } from './stage/HabitShouts'
import { HpBar } from './stage/HpBar'
import { intentTargets, threatTo } from './stage/intentTargets'
import { stageLayout } from './stage/layout'
import { sizeOf } from './stage/popupSize'
import { useShouts } from './stage/useShouts'

const hothead: QuirkView = { id: 'hothead', name: 'Hothead', text: 'Every scratch makes it angrier', answer: 'Finish it in one go', awake: true, now: '70% harder', gauge: { value: 2, max: 3 } }
const plan = (patch: Partial<IntentView>): IntentView => ({ label: 'Strike', targetId: 'hero', danger: 'medium', ...patch })
const foe = (id: string, intent: IntentView) => makeUnit(id, 1, { intent })

describe('what the other side has in store', () => {
  const battle = makeBattle({ units: [
    makeUnit('hero', 0, { hp: 60, barrier: 10 }), makeUnit('friend', 0),
    foe('one', plan({ hits: [{ id: 'hero', damage: 30, fells: false }] })),
    foe('two', plan({ danger: 'high', hits: [{ id: 'hero', damage: 45, fells: false }, { id: 'friend', damage: 20, fells: false }] })),
  ] })
  const [hero, friend, one, two] = battle.units as [ReturnType<typeof makeUnit>, ReturnType<typeof makeUnit>, ReturnType<typeof makeUnit>, ReturnType<typeof makeUnit>]
  it('adds up everybody who aims at one of yours, behind its barrier', () => {
    expect(threatTo(battle, hero)).toMatchObject({ damage: 65, falls: true, danger: 'high', foes: [{ id: 'one' }, { id: 'two' }] })
    expect(threatTo(battle, friend)).toMatchObject({ damage: 20, falls: false, foes: [{ id: 'two' }] })
  })
  it('names everybody a wide move reaches', () => {
    expect(intentTargets(battle, two).map(({ id }) => id)).toEqual(['hero', 'friend'])
    expect(intentTargets(battle, one).map(({ id }) => id)).toEqual(['hero'])
  })
  it('leaves foes and the fallen alone', () => {
    expect(threatTo(battle, one)).toBeNull()
    expect(threatTo(battle, { ...hero, hp: 0 })).toBeNull()
  })
  it('says it aloud as well', () => {
    render(<AimedBy unit={hero} threat={threatTo(battle, hero)!} />)
    expect(screen.getByRole('img', { name: 'Targeted by one, two, about 65 damage, hero would fall' }).textContent).toBe('Falls')
  })
  it('shows what the chosen card would leave of it, as something not yet done', () => {
    const { container, rerender } = render(<AimedBy unit={hero} threat={threatTo(battle, hero)!} shelter={{ id: 'hero', damage: 20, falls: false }} />)
    expect(screen.getByRole('img', { name: 'Targeted by one, two, with this move, about 20 damage' }).textContent).toBe('-20')
    expect(container.querySelector('[data-sheltered]')).not.toBeNull()
    rerender(<AimedBy unit={hero} threat={threatTo(battle, hero)!} shelter={{ id: 'hero', damage: 60, falls: true }} />)
    expect(screen.getByRole('img').textContent).toBe('Falls')
    rerender(<AimedBy unit={hero} threat={threatTo(battle, hero)!} shelter={{ id: 'hero', damage: 0, falls: false }} />)
    expect(screen.getByRole('img').textContent).toBe('0')
    rerender(<HpBar unit={friend} threat={20} sheltered={5} />)
    expect(container.querySelector('.hp-kept')).not.toBeNull()
    rerender(<HpBar unit={friend} threat={20} />)
    expect(container.querySelector('.hp-kept')).toBeNull()
  })
  it('marks the part of the health that is in danger', () => {
    const { container, rerender } = render(<HpBar unit={friend} threat={20} />)
    expect(container.querySelector('.hp-threat')).not.toBeNull()
    rerender(<HpBar unit={friend} />)
    expect(container.querySelector('.hp-threat')).toBeNull()
  })
})

describe('the size of a number', () => {
  it('follows the share of health', () => {
    expect([0.02, 0.1, 0.25, 0.5].map((weight) => sizeOf({ weight, tone: 'normal' }))).toEqual(['small', 'middle', 'large', 'huge'])
  })
  it('raises a critical and lowers what was resisted or stopped', () => {
    expect(sizeOf({ weight: 0.1, tone: 'crit' })).toBe('large')
    expect(sizeOf({ weight: 0.25, tone: 'resist' })).toBe('middle')
    expect(sizeOf({ weight: 0.5, tone: 'barrier' })).toBe('middle')
  })
})

describe('habits', () => {
  it('hang on the plate with a gauge, until their owner falls', () => {
    const { container, rerender } = render(<HabitBadge unit={makeUnit('foe', 1, { quirk: hothead })} />)
    expect(screen.getByRole('img', { name: 'Hothead. 70% harder' })).toBeTruthy()
    expect(container.querySelectorAll('.habit-gauge i[data-on="true"]')).toHaveLength(2)
    rerender(<HabitBadge unit={makeUnit('foe', 1, { quirk: hothead, hp: 0 })} />)
    expect(screen.queryByTestId('habit-badge')).toBeNull()
  })
  it('are told before the fight with their answer, and not at all without any', () => {
    const { container, rerender } = render(<HabitList quirks={[{ id: 'hothead', name: 'Hothead', text: 'Every scratch makes it angrier', answer: 'Finish it in one go' }]} />)
    expect(container.textContent).toBe('Hothead Every scratch makes it angrier. Finish it in one go.')
    rerender(<HabitList quirks={[]} />)
    expect(container.textContent).toBe('')
  })

  describe('said aloud', () => {
    afterEach(() => vi.useRealTimers())
    const battle = makeBattle()
    const said = (text: string): Frame => ({ battle, message: text, duration: 200, habit: { unit: 'foe', id: 'hothead', name: 'Hothead', text, deed: 'grows' } })
    it('stay readable after their moment, one word for each foe', () => {
      vi.useFakeTimers()
      const { result, rerender } = renderHook(({ frame }: { frame?: Frame }) => useShouts(frame, () => ({ dx: 0, dy: 0 })), { initialProps: { frame: said('35% harder') as Frame | undefined } })
      rerender({ frame: undefined })
      act(() => void vi.advanceTimersByTime(1000))
      expect(result.current.map(({ text }) => text)).toEqual(['35% harder'])
      rerender({ frame: said('70% harder') })
      expect(result.current.map(({ text }) => text)).toEqual(['70% harder'])
      act(() => void vi.advanceTimersByTime(1600))
      expect(result.current).toEqual([])
    })
    it('never leave the screen', () => {
      const places = stageLayout(375, 440, battle.units)
      const { container } = render(<HabitShouts width={375} places={places} shouts={[{ ...said('70% harder').habit!, key: 1, shift: { dx: 900, dy: 0 } }]} />)
      expect(parseInt(container.querySelector<HTMLElement>('.habit-shout')!.style.left)).toBeLessThanOrEqual(375 - 112)
    })
  })
})
