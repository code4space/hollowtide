import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BattleRewards, BattleView } from '@hollowtide/contracts'
import { makeBattle, makeUnit, mockApi, signedInHandlers } from '../../../test/fixtures'
import { renderApp } from '../../../test/renderApp'
import { teamSent } from '../battleSlice'

const rewards = (patch: Partial<BattleRewards> = {}): BattleRewards => ({
  balances: { dust: 40 }, trainerExp: 12, creatures: [{ id: 'c1', name: 'hero', expGained: 30, levelBefore: 10, levelAfter: 11, affinity: 3, rankUp: null }],
  exiled: null, story: [], summary: [], stirring: [], ...patch,
})

// Any action ends the battle
async function finish(patch: Partial<BattleView>, team?: string[]) {
  const battle = makeBattle()
  const calls = mockApi({
    ...signedInHandlers,
    'GET battles/active': () => ({ body: { battle } }),
    'POST battles/b1/actions': () => ({ body: { battle: { ...battle, version: 2, ...patch }, events: [{ t: 'end', winner: patch.winner }] } }),
    'POST battles': () => ({ body: { battle: makeBattle({ id: 'b2' }), events: [] } }),
    'GET practice': () => ({ body: { lessons: [{ id: 'elements', title: 'The Soft Spot', text: '', feature: 'harbour', reward: {}, battle: true, open: true, done: false }] } }),
  })
  const app = renderApp('/battle')
  await screen.findByTestId('command-attack')
  if (team) act(() => void app.store.dispatch(teamSent(team)))
  await act(async () => {})
  fireEvent.keyDown(document.body, { key: '5' })
  fireEvent.click(screen.getByTestId('command-defend'))
  await screen.findByTestId('screen-result')
  return { ...app, calls }
}

describe('result screen', () => {
  it('puts the next step under Enter after a win', async () => {
    const { router } = await finish({ winner: 0, rewards: rewards() })
    expect(screen.getByRole('heading', { name: 'YOU WIN' })).toBeTruthy()
    await waitFor(() => expect(document.activeElement?.hasAttribute('data-focus-first')).toBe(true))
    expect(screen.queryByTestId('result-rematch')).toBeNull()
    fireEvent.click(document.activeElement!)
    await waitFor(() => expect(router.state.location.pathname).toBe('/prepare'))
  })

  it('starts again with the same team after a loss', async () => {
    const { calls } = await finish({ winner: 1, rewards: rewards() }, ['c1'])
    await waitFor(() => expect(document.activeElement?.getAttribute('data-testid')).toBe('result-rematch'))
    fireEvent.click(document.activeElement!)
    await screen.findByTestId('command-attack')
    expect(calls.find(({ key }) => key === 'POST battles')?.body).toEqual({ mode: 'normal', creatureIds: ['c1'] })
  })

  it('shows where to practise what went wrong', async () => {
    await finish({ winner: 1, rewards: rewards(), units: [makeUnit('hero', 0, { hp: 0 }), makeUnit('foe', 1, { weakTo: ['tide'] })] })
    const room = await screen.findByTestId('result-practice')
    expect(room.textContent).toContain('The Soft Spot')
    expect(room.getAttribute('href')).toBe('/practice/elements')
  })

  it('never offers a rematch where a creature was lost', async () => {
    const units = [makeUnit('hero', 0, { hp: 0 }), makeUnit('foe', 1)]
    await finish({ mode: 'highStakes', units, winner: 1, rewards: rewards({ exiled: { id: 'c1', name: 'hero' } }) }, ['c1'])
    expect(screen.getByTestId('exile-notice').textContent).toContain('hero')
    expect(screen.queryByTestId('result-rematch')).toBeNull()
  })
})
