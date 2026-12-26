import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BattleRewards, BattleView, CommandId, SleeperStage } from '@hollowtide/contracts'
import { makeBattle, makeCaptainSheet, makeUnit, mockApi, signedInHandlers } from '../../../test/fixtures'
import { renderApp } from '../../../test/renderApp'
import { teamSent } from '../battleSlice'

const rewards = (patch: Partial<BattleRewards> = {}): BattleRewards => ({
  balances: { dust: 40 }, trainerExp: 12, creatures: [{ id: 'c1', name: 'hero', expGained: 30, levelBefore: 10, levelAfter: 11, affinity: 3, rankUp: null }],
  exiled: null, story: [], summary: [], stirring: [], ...patch,
})

// Any action ends the battle
async function finish(patch: Partial<BattleView>, team?: string[], more: Parameters<typeof mockApi>[0] = {}) {
  const battle = makeBattle()
  const calls = mockApi({
    ...signedInHandlers,
    'GET battles/active': () => ({ body: { battle } }),
    'POST battles/b1/actions': () => ({ body: { battle: { ...battle, version: 2, ...patch }, events: [{ t: 'end', winner: patch.winner }] } }),
    'POST battles': () => ({ body: { battle: makeBattle({ id: 'b2' }), events: [] } }),
    ...more,
    'PUT captain': (body) => ({ body: makeCaptainSheet((body as { commandIds: CommandId[] }).commandIds) }),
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

  it('announces what a Warden teaches, and lets it be taken along at once', async () => {
    const learned = { id: 'toll' as const, name: 'Sound the Bell', description: 'A startled foe loses 1 Guard' }
    const { calls } = await finish({ mode: 'adventure', winner: 0, rewards: rewards({ learned }) })
    expect(screen.getByTestId('new-command').textContent).toContain('Sound the Bell')
    fireEvent.click(await screen.findByTestId('take-command'))
    expect(screen.getByText('Sound the Bell', { selector: '.command-note b' })).toBeTruthy()
    fireEvent.click(screen.getByTestId('place-2'))
    await waitFor(() => expect(calls.find(({ key }) => key === 'PUT captain')?.body).toEqual({ commandIds: ['press', 'mend', 'gap', 'toll'] }))
    expect(screen.getByTestId('take-command').textContent).toBe('Your commands')
  })

  it('says nothing of a command when none was learned', async () => {
    await finish({ mode: 'adventure', winner: 0, rewards: rewards() })
    expect(screen.queryByTestId('new-command')).toBeNull()
  })

  it('starts again with the same team after a loss', async () => {
    const { calls } = await finish({ winner: 1, rewards: rewards() }, ['c1'])
    await waitFor(() => expect(document.activeElement?.getAttribute('data-testid')).toBe('result-rematch'))
    fireEvent.click(document.activeElement!)
    await screen.findByTestId('command-attack')
    expect(calls.find(({ key }) => key === 'POST battles')?.body).toEqual({ mode: 'normal', creatureIds: ['c1'] })
  })

  describe('down with a Sleeper', () => {
    const sleeper: SleeperStage = { id: 'harrowhull', depth: 2, restless: true, gates: [], phaseName: '', marks: [], ghost: null, row: null, next: null }
    const lost = { mode: 'deep', winner: 1, rewards: rewards(), boss: { ...makeBattle().boss, name: 'Harrowhull', rule: '', phase: 1, notice: '', gauge: null, omen: null, sleeper } } as Partial<BattleView>
    const again = async () => fireEvent.click(await screen.findByTestId('result-rematch'))

    it('goes for the restless one again, even after the page was loaded anew', async () => {
      const { calls } = await finish(lost, undefined, { 'POST deep/fights': () => ({ body: { battle: makeBattle({ id: 'b2' }), events: [] } }) })
      await again()
      await waitFor(() => expect(calls.find(({ key }) => key === 'POST deep/fights')?.body).toMatchObject({ sleeperId: 'harrowhull', depth: 2, restless: true }))
    })
    it('leads to the team when another fight is open by now', async () => {
      const { router } = await finish(lost, undefined, { 'POST deep/fights': () => ({ status: 409, body: { error: { code: 'battle_active', message: 'Another battle is open' } } }) })
      await again()
      await waitFor(() => expect(router.state.location.pathname + router.state.location.search).toBe('/deep/harrowhull?dive=restless'))
    })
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
