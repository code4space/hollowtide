import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PracticeId } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { serveDrill, serveLessons } from '../../../test/lessons'
import { loadFights } from '../../../test/realFights'
import { renderApp } from '../../../test/renderApp'
import { useHushed } from '../../guide/hush'
import { DrillLayer } from './DrillLayer'
import { askedPlaces } from './places'
import type { Drill } from './useDrill'

// Longer than a page needs before it can be turned
const SETTLED = 300
const PATIENT = { timeout: 5000 }

let fights: Awaited<ReturnType<typeof loadFights>>
beforeAll(async () => { fights = await loadFights() }, 30_000)
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

const settle = () => new Promise((done) => setTimeout(done, SETTLED))
const text = async () => (await screen.findByTestId('drill-text', {}, PATIENT)).textContent
const step = () => screen.getByTestId('drill-step').textContent
const moves = (calls: { key: string }[]) => calls.filter(({ key }) => key.endsWith('/actions')).length
const press = (testId: string) => fireEvent.click(screen.getByTestId(testId))
const target = (id: string) => fireEvent.click(document.querySelector(`[data-unit-button="${id}"]`)!)

async function enter(lesson: PracticeId) {
  const served = serveDrill(fights, lesson)
  renderApp(`/practice/${lesson}`)
  await text()
  return served
}
async function hearOut() {
  await screen.findByTestId('drill-card', {}, PATIENT)
  while (screen.queryByTestId('drill-next')) {
    await settle()
    press('drill-next')
  }
}

describe('the guide beside a fight', () => {
  function Guide({ lesson }: { lesson: Partial<Drill> }) {
    return <><DrillLayer lesson={{ battle: null, speech: null, asks: null, refusal: null, praise: null, ...lesson } as Drill} /><output>{useHushed() ? 'quiet' : 'speaks'}</output></>
  }
  it('keeps quiet in a drill only', () => {
    const { rerender } = render(<Guide lesson={{ drill: null }} />)
    expect(screen.getByRole('status').textContent).toBe('speaks')
    rerender(<Guide lesson={{ drill: { at: 1 } as Drill['drill'] }} />)
    expect(screen.getByRole('status').textContent).toBe('quiet')
  })
})

describe('a drill', () => {
  it('speaks first, one short page after another, with the cards at rest', async () => {
    await enter('turns')
    const card = screen.getByRole('dialog', { name: 'Perrin' })
    expect(within(card).getByRole('img', { name: 'Page 1 of 2' })).toBeTruthy()
    expect(document.querySelector('.deck')!.hasAttribute('inert')).toBe(true)
    const first = await text()
    await settle()
    press('drill-next')
    expect(await text()).not.toBe(first)
    expect(screen.getByRole('img', { name: 'Page 2 of 2' })).toBeTruthy()
  })

  it('gives every page its place before it is seen', async () => {
    await enter('turns')
    const shelf = () => document.querySelector<HTMLElement>('.drill-shelf')!
    expect(shelf().style.transform).toMatch(/^translateY\(\d+px\)$/)
    await settle()
    // No frame may pass in between
    vi.stubGlobal('requestAnimationFrame', () => 0)
    press('drill-next')
    expect(shelf().style.transform).toMatch(/^translateY\(\d+px\)$/)
  })

  it('does not let a double click skip a page', async () => {
    await enter('turns')
    await settle()
    press('drill-next')
    const second = await text()
    press('drill-next')
    expect(await text()).toBe(second)
  })

  it('lights what it asks for, and says at everything else why it waits', async () => {
    const { battle } = await enter('turns')
    await hearOut()
    const asks = battle().drill!.asks!
    expect(screen.getByTestId('drill-task').textContent).toBe(asks.task)
    expect(askedPlaces(battle(), asks).map(({ dataset }) => dataset.card)).toEqual(['attack'])
    expect(screen.getByTestId('drill-light')).toBeTruthy()

    const [lit, ...others] = document.querySelectorAll<HTMLElement>('.deck [data-card]')
    expect(lit!.dataset.rest).toBeUndefined()
    expect(lit!.getAttribute('aria-disabled')).toBeNull()
    expect(others.length).toBeGreaterThan(2)
    for (const card of others) {
      expect(card.dataset.rest).toBe('true')
      expect(card.getAttribute('aria-disabled')).toBe('true')
      expect(card.getAttribute('aria-description')).toBe(asks.refusal)
    }
  })

  it('explains a wrong card without spending the turn', async () => {
    const { calls, battle } = await enter('turns')
    await hearOut()
    const sound = vi.spyOn(audio, 'play')
    press('command-defend')
    expect((await screen.findByTestId('drill-refusal')).textContent).toContain(battle().drill!.asks!.refusal)
    expect(sound).toHaveBeenCalledWith('miss')
    expect(moves(calls)).toBe(0)
    expect(step()).toContain('Step 1 of')
  })

  it('explains a wrong target, and asks again', async () => {
    const { calls } = await enter('turns')
    await hearOut()
    press('command-attack')
    target('b1')
    expect((await screen.findByTestId('drill-refusal', {}, PATIENT)).textContent).toContain('Quarrat hangs third')
    expect(moves(calls)).toBe(1)
    expect(step()).toContain('Step 1 of')
    expect(screen.getByTestId('drill-strip').dataset.state).toBe('asks')
  })

  it('goes on after the right move only, and tells what it did', async () => {
    const { battle } = await enter('turns')
    await hearOut()
    const sound = vi.spyOn(audio, 'play')
    press('command-attack')
    target('b0')
    await waitFor(() => expect(sound).toHaveBeenCalledWith('claim'))
    expect(await text()).toMatch(/\d+ damage/)
    expect(screen.getByTestId('drill-card').dataset.kind).toBe('result')
    expect(step()).toContain('Step 2 of')
    expect(battle().drill!.at).toBe(2)
  })

  it('praises the move that was asked for, and no later one', async () => {
    const { calls } = await enter('turns')
    await hearOut()
    press('command-attack')
    target('b0')
    await waitFor(() => expect(moves(calls)).toBe(1))
    await hearOut()
    // Something else than the second step asks for
    const wrong = document.querySelector<HTMLElement>('.deck [data-card="attack"]')!
    fireEvent.click(wrong)
    if (document.querySelector('[data-unit-button="b1"]')) target('b1')
    expect(screen.queryByTestId('drill-praise')).toBeNull()
  })

  it('repeats its pages when asked, but not the last result', async () => {
    await enter('turns')
    await hearOut()
    press('command-attack')
    target('b0')
    expect(await text()).toMatch(/\d+ damage/)
    await hearOut()
    press('drill-again')
    expect(screen.getByTestId('drill-card').dataset.kind).toBe('page')
  })

  it('stands where it stood after a reload', async () => {
    await enter('turns')
    await hearOut()
    press('command-attack')
    target('b0')
    expect(await text()).toMatch(/\d+ damage/)
    cleanup()
    renderApp('/battle')
    expect(await text()).toMatch(/\d+ damage/)
    expect(step()).toContain('Step 2 of')
  })

  it('gives a foe away on its plate only, where the lesson is reading plates', async () => {
    await enter('turns')
    await hearOut()
    press('command-attack')
    expect(document.querySelectorAll('.outlook')).not.toHaveLength(0)
    target('b0')
    await screen.findByTestId('drill-card', {}, PATIENT)
    await hearOut()
    const isReadable = () => {
      expect(document.querySelectorAll('.outlook')).toHaveLength(0)
      expect(document.querySelectorAll('.plate[data-side="1"] .plate-weak')).toHaveLength(2)
    }
    isReadable()
    press('command-attack')
    isReadable()
    target('b1')
    expect((await screen.findByTestId('drill-refusal', {}, PATIENT)).textContent).toContain('Look for Tide behind "Weak"')
    isReadable()
  })

  it('takes the reason away with the next press, not with the one that was wrong', async () => {
    await enter('turns')
    await hearOut()
    press('command-defend')
    expect(await screen.findByTestId('drill-refusal')).toBeTruthy()
    fireEvent.pointerDown(document.body)
    await waitFor(() => expect(screen.queryByTestId('drill-refusal')).toBeNull())
  })

  it('leaves every other fight alone', async () => {
    const { battle } = fights('turns').opening
    serveLessons({ handlers: { 'GET battles/active': () => ({ body: { battle: { ...battle, mode: 'arena', lesson: null, drill: null } } }) } })
    renderApp('/battle')
    expect((await screen.findByTestId('command-defend')).dataset.rest).toBeUndefined()
    expect(screen.queryByTestId('drill-strip')).toBeNull()
    expect(screen.queryByTestId('drill-card')).toBeNull()
  })
})

describe('the free turns', () => {
  async function enterFree() {
    const served = serveDrill(fights, 'turns', { answered: 'all' })
    renderApp('/battle')
    await hearOut()
    return served
  }
  const task = () => screen.getByTestId('drill-task').textContent
  const state = () => screen.getByTestId('drill-strip').dataset.state
  async function attackFirst() {
    press('command-attack')
    fireEvent.click(document.querySelector('[data-unit-button]:is([data-mark="main"], [data-mark="option"])')!)
    await screen.findByTestId('drill-card', {}, PATIENT)
  }

  it('keep one goal open until it was reached, and only then say yes', async () => {
    const { battle } = await enterFree()
    expect(state()).toBe('goal')
    expect(task()).toBe('Still to do: Be ready once when a sign points at you')
    expect(screen.getByTestId('drill-left').textContent).toBe('3 turns left')

    await attackFirst()
    expect(state()).toBe('goal')
    expect(screen.getByTestId('drill-card').querySelector('.drill-title img')).toBeNull()
    await hearOut()

    // Now the sign points at whoever acts
    expect(battle().units.some(({ intent }) => intent?.targetId === battle().activeUnit)).toBe(true)
    press('command-defend')
    if (screen.queryByTestId('command-defend')?.dataset.armed) press('command-defend')
    await screen.findByTestId('drill-card', {}, PATIENT)
    expect(state()).toBe('done')
    expect(screen.getByTestId('drill-card').querySelector('.drill-title img')).toBeTruthy()
    expect(task()).toBe(battle().drill!.goal!.task)
  })

  it('name a missed chance with its number', async () => {
    await enterFree()
    await attackFirst()
    await hearOut()
    await attackFirst()
    expect(await text()).toMatch(/Guard would have kept \d+ health/)
    expect(state()).toBe('goal')
    expect(screen.getByTestId('drill-left').textContent).toBe('One turn left')
  })
})

describe('every drill', () => {
  it.each(['turns', 'captain', 'together', 'weather', 'elements', 'ultimates'] as const)('%s only asks for what the page can light', async (lesson) => {
    const fight = fights(lesson)
    let { battle } = fight.opening
    while (battle.drill!.asks) {
      const unit = battle.units.find(({ id }) => id === battle.activeUnit)!
      const known = ['attack', 'defend', 'ultimate', ...unit.skills.map(({ id }) => id), ...(battle.captain?.commands.map(({ id }) => id) ?? [])]
      expect(known).toEqual(expect.arrayContaining(battle.drill!.asks.cards))
      expect(battle.units.map(({ id }) => id)).toEqual(expect.arrayContaining(battle.drill!.asks.targets))
      battle = fight.act(fight.answer()!).battle
    }
    expect(battle.drill!.free).toBeGreaterThan(0)
  })
})
