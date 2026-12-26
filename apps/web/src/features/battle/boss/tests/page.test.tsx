import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BattleEvent, BattleRewards, BattleView } from '@hollowtide/contracts'
import { dive, toTell, viewOf } from '../../../../../tools/deep/fight'
import { mockApi, signedInHandlers } from '../../../../test/fixtures'
import { renderApp } from '../../../../test/renderApp'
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
})

describe('after the fight', () => {
  async function end(winner: 0 | 1, rewards: BattleRewards) {
    const last = viewOf(at(HARROW, 3))
    const over: BattleView = { ...last, version: 2, winner, rewards, units: last.units.map((unit) => (unit.side === winner ? unit : unit.boss ? { ...unit, hp: 0 } : unit)) }
    const app = await fight(last, { battle: over, events: [{ t: 'end', winner }] })
    await act(async () => {})
    fireEvent.click(await screen.findByTestId('command-defend'))
    await screen.findByTestId('screen-result')
    return app
  }

  it('says what hurt most and what helps, and dives again with the same team', async () => {
    const { calls, router } = await end(1, deep({ advice: { name: 'Anchor Drop', share: 61, text: 'If the marked one Guards, the anchor sticks.' }, learned: ['It marks whoever hits hardest.'] }))
    const advice = screen.getByTestId('deep-advice')
    expect(advice.textContent).toContain('Anchor Drop')
    expect(advice.textContent).toContain('61%')
    expect(screen.getByText('It marks whoever hits hardest.')).toBeTruthy()
    fireEvent.click(await screen.findByTestId('result-rematch'))
    await waitFor(() => expect(calls.some(({ key }) => key === 'POST deep/fights')).toBe(true))
    expect(calls.find(({ key }) => key === 'POST deep/fights')!.body).toMatchObject({ sleeperId: 'harrowhull', depth: 1 })
    await waitFor(() => expect(router.state.location.pathname).toBe('/battle'))
  })

  it('shows what stays from a first win', async () => {
    await end(0, deep({ first: true, title: 'All Hands', flag: { id: 'harrowhull', name: 'The Torn Jack', gilded: false }, feats: ['Dry Feet'] }))
    for (const text of [/All Hands/, /The Torn Jack/, /Dry Feet/, /Harrowhull sleeps again/]) expect(screen.getAllByText(text).length).toBeGreaterThan(0)
    expect(screen.queryByTestId('result-rematch')).toBeNull()
  })
})
