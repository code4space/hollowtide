import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BattleEvent, BattleRewards, BattleView, CreatureView } from '@hollowtide/contracts'
import { dive, toTell, viewOf } from '../../../../../tools/deep/fight'
import { creature, mockApi, signedInHandlers } from '../../../../test/fixtures'
import { listen } from '../../../../life/calls'
import { renderApp } from '../../../../test/renderApp'
import { settingsChanged, type Settings } from '../../../settings/settingsSlice'
import { foesOf } from '../figure'
import { at, HARROW } from './fight'

const NOTES = { sleepers: [{ id: 'harrowhull', notes: [{ hint: 'Something about the anchor.', text: null }, { hint: 'Something about the hatch.', text: 'Break the Hatch Arm first.' }] }] }
const deep = (patch: Partial<NonNullable<BattleRewards['deep']>> = {}): BattleRewards => ({
  balances: {}, trainerExp: 0, creatures: [], exiled: null, story: [], summary: [], stirring: [],
  deep: { sleeperId: 'harrowhull', depth: 1, first: false, familiar: null, title: null, flag: null, feats: [], learned: [], advice: null, ...patch },
})

async function fight(battle: BattleView, answer: { battle: BattleView; events: BattleEvent[] } = { battle, events: [] }) {
  const calls = mockApi({
    ...signedInHandlers,
    'GET battles/active': () => ({ body: { battle } }),
    'GET deep': () => ({ body: NOTES }),
    'POST battles/deep/actions': () => ({ body: answer }),
    'POST deep/fights': () => ({ body: { battle: { ...battle, id: 'again' }, events: [] } }),
  })
  const app = renderApp('/battle')
  await screen.findByTestId('boss-bar')
  return { ...app, calls }
}
const marked = viewOf(toTell(dive(HARROW).state, 'anchorDrop'))

describe('a fight with a Sleeper', () => {
  it('shows its bar, its arms and what is raised, in place of the strip of a Warden', async () => {
    await fight(marked)
    const [lead, ...arms] = foesOf(marked)
    expect(within(screen.getByTestId('boss-bar')).getByRole('meter').getAttribute('aria-valuenow')).toBe(`${lead!.hp}`)
    expect(document.querySelectorAll('.boss-gate')).toHaveLength(2)
    for (const { id } of arms) expect(screen.getByTestId(`part-chip-${id}`)).toBeTruthy()
    const sign = screen.getByTestId('tell-sign')
    expect(sign.textContent).toContain('Anchor Drop')
    expect(sign.textContent).toContain('Guards, the anchor sticks')
    expect(document.querySelector('.boss-strip')).toBeNull()
  })

  it('leaves out what is not on the field, and shows the health it would get back', async () => {
    const [lead, arm] = foesOf(marked)
    const battle: BattleView = {
      ...marked, units: marked.units.map((unit) => (unit === arm ? { ...unit, away: true } : unit === lead ? { ...unit, hp: 100 } : unit)),
      boss: { ...marked.boss!, sleeper: { ...marked.boss!.sleeper!, ghost: 200 } },
    }
    await fight(battle)
    expect(screen.queryByTestId(`part-chip-${arm!.id}`)).toBeNull()
    expect(document.querySelector('.boss-health-ghost')).toBeTruthy()
  })

  it('opens its rule, with what is known and what is not', async () => {
    await fight(marked)
    fireEvent.click(screen.getByTestId('boss-bar'))
    const sheet = await screen.findByTestId('boss-sheet')
    await waitFor(() => expect(sheet.querySelectorAll('.sleeper-notes li')).toHaveLength(2))
    expect([...sheet.querySelectorAll('.sleeper-notes li')].map((line) => line.getAttribute('data-known'))).toEqual(['false', 'true'])
    expect(sheet.textContent).toContain('is raised')
  })

  it('puts what lies on the great one into words there', async () => {
    const [lead] = foesOf(marked)
    await fight({ ...marked, units: marked.units.map((unit) => (unit === lead ? { ...unit, broken: true } : unit)) })
    fireEvent.click(screen.getByTestId('boss-bar'))
    expect((await screen.findByTestId('sheet-conditions')).textContent).toContain('Broken. Loses its next turn')
  })
})

describe('after the fight', () => {
  async function end(winner: 0 | 1, rewards: BattleRewards, { level, settings }: { level?: number; settings?: Partial<Settings> } = {}) {
    const last = viewOf(at({ ...HARROW, level }, level ? 1 : 3))
    const over: BattleView = { ...last, version: 2, winner, rewards, units: last.units.map((unit) => (unit.side === winner ? unit : unit.boss ? { ...unit, hp: 0 } : unit)) }
    const app = await fight(last, { battle: over, events: [{ t: 'end', winner }] })
    await act(async () => {})
    if (settings) act(() => void app.store.dispatch(settingsChanged(settings)))
    fireEvent.click(await screen.findByTestId('command-defend'))
    await screen.findByTestId('screen-result')
    return app
  }

  it('says what hurt most and what helps, and dives again with the same team', async () => {
    const { calls, router } = await end(1, deep({ advice: { name: 'Anchor Drop', share: 61, text: 'If the marked one Guards, the anchor sticks.' }, learned: ['It marks whoever hits hardest.'] }))
    const advice = screen.getByTestId('deep-advice')
    expect(advice.textContent).toContain('Anchor Drop')
    expect(advice.textContent).toContain('61%')
    expect(screen.queryByTestId('deep-levels')).toBeNull()
    expect(screen.getByText('It marks whoever hits hardest.')).toBeTruthy()
    fireEvent.click(await screen.findByTestId('result-rematch'))
    await waitFor(() => expect(calls.some(({ key }) => key === 'POST deep/fights')).toBe(true))
    expect(calls.find(({ key }) => key === 'POST deep/fights')!.body).toMatchObject({ sleeperId: 'harrowhull', depth: 1 })
    await waitFor(() => expect(router.state.location.pathname).toBe('/battle'))
  })

  it('leads with the reason and what was learned, then shows the team and every way on', async () => {
    await end(1, deep({ advice: { name: 'Anchor Drop', share: 61, text: 'It sticks.' }, learned: ['It marks whoever hits hardest.'] }))
    const inOrder = [screen.getByRole('heading', { name: 'YOU LOSE' }), screen.getByTestId('deep-advice'), screen.getByTestId('deep-learned'), screen.getByRole('list', { name: 'Your team' })]
    inOrder.slice(1).forEach((part, i) => expect(inOrder[i]!.compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy())
    expect((await screen.findByTestId('result-practice')).getAttribute('href')).toBe('/practice')
    expect(screen.getByTestId('result-deep').textContent).toBe('Change team')
  })

  it('gives a reason without a share in its own words', async () => {
    await end(1, deep({ advice: { name: 'The Clock Strikes', share: null, text: 'It gave itself back 41,200 health in 12 strikes.' } }))
    const { textContent } = screen.getByTestId('deep-advice')
    expect(textContent).toContain('It gave itself back 41,200 health in 12 strikes.')
    expect(textContent).not.toMatch(/%|null/)
  })

  it('says when levels are the reason, and where they come from', async () => {
    await end(1, deep(), { level: 4 })
    const line = screen.getByTestId('deep-levels')
    expect(line.textContent).toContain('7 levels below')
    expect(within(line).getByRole('link').getAttribute('href')).toBe('/adventure')
  })

  it('shows what stays from a first win', async () => {
    await end(0, deep({ first: true, title: 'All Hands', flag: { id: 'harrowhull', name: 'The Torn Jack', gilded: false }, feats: ['Dry Feet'] }))
    for (const text of [/All Hands/, /The Torn Jack/, /Dry Feet/, /Harrowhull sleeps again/]) expect(screen.getAllByText(text).length).toBeGreaterThan(0)
    expect(screen.queryByTestId('result-rematch')).toBeNull()
    expect(screen.queryByTestId('companion')).toBeNull()
  })

  describe('with somebody who stayed awake', () => {
    const familiar: CreatureView = { ...creature, id: 'new', gist: 'Keeps the team going: heals the others.', species: { ...creature.species, name: 'Inkeeper' } }
    const SHOWN = { battleSpeed: '2x' } as const
    const bring = (settings?: Partial<Settings>) => end(0, deep({ first: true, familiar, title: 'All Hands' }), { settings })

    it('meets it alone, before any number', async () => {
      await bring()
      const stage = screen.getByTestId('companion')
      expect(within(stage).getByRole('heading', { level: 1 }).textContent).toBe('Inkeeper joins you')
      expect(stage.textContent).toContain('Keeps the team going')
      expect(screen.queryByRole('list', { name: 'Your team' })).toBeNull()
      expect(screen.queryByText('All Hands')).toBeNull()
    })

    it('goes on with two presses of a key, and then shows the rest', async () => {
      await bring(SHOWN)
      expect(screen.getByTestId('companion').dataset.settled).toBe('false')
      fireEvent.keyDown(document.body, { key: 'Enter' })
      const onward = screen.getByTestId('companion-next')
      await waitFor(() => expect(document.activeElement).toBe(onward))
      fireEvent.click(onward)
      expect(screen.queryByTestId('companion')).toBeNull()
      expect(screen.getByRole('heading', { name: 'YOU WIN' })).toBeTruthy()
      expect(within(screen.getByTestId('dream-joined')).getByRole('link', { name: 'Inkeeper' }).getAttribute('href')).toBe('/collection/new')
      // Its show begins only now
      expect(screen.getByTestId('screen-result').dataset.settled).toBe('false')
    })

    it('speaks up by itself, and again when asked', async () => {
      await bring(SHOWN)
      const heard: string[] = []
      const stop = listen(({ form, call }) => heard.push(`${form} ${call}`))
      fireEvent.pointerDown(screen.getByTestId('companion'))
      await waitFor(() => expect(heard).toEqual([`${familiar.species.sprite} happy`]))
      fireEvent.click(screen.getByTestId('companion-voice'))
      expect(heard).toHaveLength(2)
      stop()
    })

    it.each([['skips fights', undefined], ['wants less motion', { ...SHOWN, reducedMotion: true }]] as const)('stands there at once for whoever %s', async (_who, settings) => {
      await bring(settings)
      expect(screen.getByTestId('companion').dataset.settled).toBe('true')
      expect(document.activeElement).toBe(screen.getByTestId('companion-next'))
    })
  })
})
