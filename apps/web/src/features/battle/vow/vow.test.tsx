import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BattleEvent, BattleRewards, BattleView, VowStandView } from '@hollowtide/contracts'
import { creature, makeBattle, makeUnit, mockApi, signedInHandlers } from '../../../test/fixtures'
import { makeVow } from '../../../test/helm'
import { listen } from '../../../test/heard'
import { renderApp } from '../../../test/renderApp'
import { sceneFor } from '../stage/sceneFor'
import { buildFrames } from '../timeline'
import { ForfeitSheet } from '../sheets/ForfeitSheet'
import { VowSeal } from './VowSeal'

const faint = (unit: string): BattleEvent => ({ t: 'faint', unit })
const trial = (patch: Partial<BattleView> = {}) => makeBattle({ mode: 'trial', vow: makeVow(), units: [makeUnit('hero', 0), makeUnit('friend', 0), makeUnit('foe', 1), makeUnit('tank', 1)], ...patch })
const statesOf = (vow: Partial<VowStandView>, end: VowStandView['state'], events: BattleEvent[]) => {
  const from = trial({ vow: makeVow(vow) })
  return buildFrames(from, events, { ...from, version: 2, vow: makeVow({ ...vow, state: end }) }).map(({ battle }) => battle.vow?.state)
}

describe('when a vow turns', () => {
  it('breaks where somebody falls, not before', () => {
    expect(statesOf({}, 'broken', [{ t: 'guard', unit: 'hero', guard: 1 }, faint('friend'), { t: 'guard', unit: 'foe', guard: 1 }])).toEqual(['open', 'broken', 'broken'])
  })
  it('is not touched by the fall of a foe', () => {
    expect(statesOf({}, 'broken', [faint('foe'), faint('friend')])).toEqual(['open', 'broken'])
  })
  it('stays as it was without anybody falling', () => {
    expect(statesOf({}, 'open', [{ t: 'guard', unit: 'hero', guard: 1 }])).toEqual(['open'])
  })
})

describe('the seal of a vow', () => {
  it('counts, and says it only when something changes', () => {
    const vow = makeVow({ gauge: { value: 1, max: 3, label: 'Reactions' } })
    const { rerender } = render(<VowSeal vow={vow} />)
    expect(screen.getByRole('img', { name: 'Reactions: 1 of 3' })).toBeTruthy()
    expect(screen.queryByTestId('vow-news')).toBeNull()
    rerender(<VowSeal vow={{ ...vow, state: 'kept' }} />)
    expect(screen.getByTestId('vow-news').textContent).toBe('The vow is kept. Now finish it.')
    expect(screen.getByTestId('vow').textContent).toContain('Kept')
  })
  it('writes long counts as a number', () => {
    render(<VowSeal vow={makeVow({ gauge: { value: 7, max: 20 } })} />)
    expect(screen.getByRole('img', { name: '7 of 20' }).textContent).toBe('7/20')
  })
})

describe('what a trial sounds like', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([['kept', 'vowKept'], ['broken', 'vowBroken']] as const)('tells once that a vow is %s, and not again after a reload', (state, name) => {
    const sounds = listen()
    const { rerender, unmount } = render(<VowSeal vow={makeVow()} />)
    expect(sounds.names()).toEqual([])
    for (let times = 0; times < 2; times++) rerender(<VowSeal vow={makeVow({ state })} />)
    expect(sounds.names()).toEqual([name])
    unmount()
    expect(sounds.heard[0]!.stopped).not.toBeNull()
    render(<VowSeal vow={makeVow({ state })} />)
    expect(sounds.names()).toEqual([name])
  })

  it.each([[true, 'trialPassed'], [false, 'defeat']])('when it is passed: %s, ends with %s', async (passed, theme) => {
    const sounds = listen()
    await finish({ passed, kept: passed })
    expect(sounds.heard.filter(({ kind }) => kind === 'jingle').map(({ name }) => name)).toEqual([theme])
    expect(sounds.count('waxSeal')).toBe(passed ? 1 : 0)
  })

  it('is ready when somebody comes back in the middle', async () => {
    const sounds = listen()
    mockApi({ ...signedInHandlers, 'GET battles/active': () => ({ body: { battle: trial() } }) })
    renderApp('/battle')
    await screen.findByTestId('vow', {}, { timeout: 25_000 })
    expect(sounds.parts).toContain('trials')
    expect(sounds.tracks.at(-1)).toBe('rival')
  })
})

type Verdict = NonNullable<BattleRewards['trial']>
const verdict = (patch: Partial<Verdict> = {}): Verdict => ({ creatureId: 'c1', name: 'hero', into: 'foe', passed: false, kept: false, text: 'Friend fell in round four. Mend sooner.', ...patch })
const PATH = { speciesId: 5, species: null, whisper: '', ready: false, changes: null, needs: [], trial: { name: 'The Reflection', text: '', vow: makeVow(), level: 12, foes: null, tries: 1, passed: false, opensWith: null } }

async function finish(patch: Partial<Verdict>, winner: 0 | 1 = 0) {
  const battle = trial()
  const after = { ...battle, version: 2, winner, vow: makeVow({ state: patch.kept ? 'kept' : 'broken' }) }
  const rewards = { balances: {}, trainerExp: 0, creatures: ['c1', 'c2'].map((id) => ({ id, name: id, expGained: 0, levelBefore: 1, levelAfter: 1, affinity: 0, rankUp: null })), exiled: null, story: [], summary: [], stirring: [], trial: verdict(patch) }
  const calls = mockApi({
    ...signedInHandlers,
    'GET battles/active': () => ({ body: { battle } }),
    'GET roster/c1': () => ({ body: { ...creature, evolutions: [PATH] } }),
    'POST battles/b1/actions': () => ({ body: { battle: { ...after, rewards }, events: [{ t: 'end', winner }] } }),
    'POST roster/c1/trial': () => ({ body: { battle: trial({ id: 'b2' }), events: [] } }),
  })
  const app = renderApp('/battle')
  await screen.findByTestId('command-attack', {}, { timeout: 25_000 })
  await act(async () => {})
  fireEvent.keyDown(document.body, { key: '5' })
  fireEvent.click(screen.getByTestId('command-defend'))
  await screen.findByTestId('trial-verdict')
  return { ...app, calls }
}

describe('the end of a trial', () => {
  it('celebrates one that is passed and leads to the friend', async () => {
    const { router } = await finish({ passed: true, kept: true, text: 'All three still stand.' })
    expect(screen.getByRole('heading', { name: 'PASSED' })).toBeTruthy()
    expect(screen.getByTestId('trial-text').textContent).toBe('All three still stand.')
    expect(screen.queryByTestId('result-rematch')).toBeNull()
    expect(screen.getByTestId('result-trial').textContent).toBe('To hero')
    fireEvent.click(screen.getByTestId('result-trial'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/collection/c1'))
  })

  it('says what broke the vow, even after a win, and tries again with the same friends', async () => {
    const { calls } = await finish({ kept: false })
    expect(screen.getByRole('heading', { name: 'VOW BROKEN' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'YOU WIN' })).toBeNull()
    expect(screen.getByTestId('trial-text').textContent).toBe('Friend fell in round four. Mend sooner.')
    fireEvent.click(await screen.findByTestId('result-rematch'))
    await waitFor(() => expect(calls.find(({ key }) => key === 'POST roster/c1/trial')?.body).toEqual({ targetSpeciesId: 5, creatureIds: ['c1', 'c2'] }))
    await waitFor(() => expect(screen.queryByTestId('trial-verdict')).toBeNull())
    expect(screen.getByTestId('vow')).toBeTruthy()
  })

  it('does not blame the vow for a lost fight', async () => {
    await finish({ kept: true }, 1)
    expect(screen.getByRole('heading', { name: 'NOT YET' })).toBeTruthy()
    expect(screen.getByText('The vow held')).toBeTruthy()
    expect(screen.getByTestId('result-trial').textContent).toBe('Back')
  })
})

it('may be left without a loss', () => {
  render(<ForfeitSheet mode="trial" onConfirm={() => undefined} onClose={() => undefined} />)
  expect(screen.getByRole('dialog', { name: 'Step back?' }).textContent).toContain('Nothing is lost.')
  expect(screen.queryByText(/counts as a loss/)).toBeNull()
})

it('stands before still water', () => {
  expect(sceneFor(trial())).toBe('battle/stillwater')
})
