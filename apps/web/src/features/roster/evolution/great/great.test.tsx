import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CreatureView, EvolutionPathView } from '@hollowtide/contracts'
import { makeBattle, mockApi, player, signedInHandlers } from '../../../../test/fixtures'
import { listen } from '../../../../test/heard'
import { renderApp } from '../../../../test/renderApp'
import { DOLMENACE, greatPath, hiddenPath, makeKin, need, trial } from '../../testing'
import { clarityOf, sightOf } from './clarity'
import { inOrder, waysTo } from './order'
import { footingOf, strongAgainst, triesText, warningOf } from './trialWords'

describe('the shape in the water', () => {
  it('clears with every need, and only then', () => {
    const [begun, nearly, ready] = (['begun', 'nearly', 'ready'] as const).map((stage) => clarityOf(greatPath(stage)))
    expect(begun).toBeGreaterThan(0)
    expect(begun).toBeLessThan(nearly!)
    expect(nearly).toBeLessThan(1)
    expect(ready).toBe(1)
  })
  it('never lets riddles give anything away', () => {
    expect(clarityOf({ ready: false, needs: [need({ kind: 'fed', text: '?', known: false, progress: 5, target: 9 })] })).toBe(0)
    expect(sightOf(hiddenPath)).toContain('Only ripples')
  })
})

describe('what comes next', () => {
  const kinds = (path: EvolutionPathView) => inOrder(path.needs, path.trial).ahead.map(({ kind }) => kind)
  it('puts the trial first once it may be tried', () => {
    expect(kinds({ ...greatPath('begun'), trial: trial() })[0]).toBe('trial')
  })
  it('puts what is nearly done before the rest, a closed trial late and riddles last', () => {
    expect(kinds(greatPath('begun'))).toEqual(['level', 'memory', 'bond', 'echoes', 'amber', 'trial'])
    expect(kinds(hiddenPath).at(-1)).toBe('fed')
  })
  it('only points at doors that are open', () => {
    expect(waysTo('amber', [])).toEqual([])
    expect(waysTo('amber', ['deep']).map(({ to }) => to)).toEqual(['/deep'])
    expect(waysTo('rank', []).map(({ to }) => to)).toEqual(['?page=abilities'])
  })
})

describe('the words of a trial', () => {
  it('measures a team against the reflection', () => {
    expect([36, 34, 30].map((level) => footingOf(level, { level: 36 }))).toEqual(['fine', 'hard', 'steep'])
    expect(warningOf([36, 35], { level: 36 })).toBeNull()
    expect(warningOf([36, 20], { level: 36 })).toContain('One of you')
    expect(warningOf([20, 20], { level: 36 })).toContain('All of you')
  })
  it('counts tries without blame', () => {
    expect([0, 1, 4].map((tries) => triesText({ tries }))).toEqual(['You have not tried it yet.', 'Tried once.', 'Tried 4 times.'])
  })
  it('only names what helps against one of them and hurts against none', () => {
    expect(strongAgainst(['stone', 'gloom'])).toEqual(['bloom', 'gale', 'frost'])
    // Stone stops spark, though spark beats gloom
    expect(strongAgainst(['stone', 'gloom'])).not.toContain('spark')
    expect(strongAgainst([])).toEqual([])
  })
})

function open(kin: CreatureView, handlers: typeof signedInHandlers = {}) {
  const calls = mockApi({ ...signedInHandlers, 'GET player': () => ({ body: player }), 'GET roster/c1': () => ({ body: kin }), ...handlers })
  renderApp('/collection/c1?page=evolution')
  return calls
}
const path = `path-${DOLMENACE.id}`
const click = async (id: string) => fireEvent.click(await screen.findByTestId(id))

describe('the page of a great change', () => {
  it('shows one path at a time when there are two', async () => {
    open(makeKin())
    expect(await screen.findByTestId(path)).toBeTruthy()
    await click(`look-${hiddenPath.speciesId}`)
    expect(screen.queryByTestId(path)).toBeNull()
    expect(within(screen.getByTestId(`path-${hiddenPath.speciesId}`)).getByText('Somebody new')).toBeTruthy()
  })

  it('names the vow, and keeps the trial shut until it opens', async () => {
    open(makeKin({ evolutions: [greatPath('begun')] }))
    const card = within(await screen.findByTestId('trial'))
    expect(card.getByText('Nobody falls')).toBeTruthy()
    expect(card.getByTestId('trial-closed').textContent).toContain('Reach level 34.')
    expect(card.queryByTestId('start-trial')).toBeNull()
  })

  it('starts the trial with the Familiar itself in front', async () => {
    const calls = open(makeKin({ level: 36, evolutions: [greatPath('nearly')] }), { 'POST roster/c1/trial': () => ({ body: { battle: makeBattle(), events: [] } }) })
    await click('start-trial')
    await waitFor(() => expect(calls.filter(({ key }) => key === 'POST roster/c1/trial')).toHaveLength(1))
    expect(calls.find(({ key }) => key === 'POST roster/c1/trial')?.body).toEqual({ targetSpeciesId: DOLMENACE.id, creatureIds: ['c1'] })
  })

  it('starts nothing while it is away at the mill, and says why', async () => {
    const calls = open(makeKin({ awayUntil: '2099-01-01T00:00:00Z', evolutions: [greatPath('nearly')] }))
    await click('start-trial')
    expect(screen.getByTestId('start-trial').textContent).toBe('It is at the mill')
    expect(calls.some(({ key }) => key === 'POST roster/c1/trial')).toBe(false)
  })

  it('leaves friends at home who are at the mill, and says who', async () => {
    const friend = makeKin({ id: 'c2', species: { ...DOLMENACE, id: 9, name: 'Kettlewren', sprite: 'kettlewren' }, awayUntil: '2099-01-01T00:00:00Z' })
    const paired = { ...player, loadout: ['c1', 'c2'] }
    const calls = open(makeKin({ level: 36, evolutions: [greatPath('nearly')] }), {
      'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: paired } }), 'GET player': () => ({ body: paired }), 'GET roster/c2': () => ({ body: friend }),
      'POST roster/c1/trial': () => ({ body: { battle: makeBattle(), events: [] } }),
    })
    expect((await screen.findByTestId('trial-busy')).textContent).toContain('Kettlewren is at the mill')
    await click('start-trial')
    await waitFor(() => expect(calls.find(({ key }) => key === 'POST roster/c1/trial')?.body).toEqual({ targetSpeciesId: DOLMENACE.id, creatureIds: ['c1'] }))
  })

  it('wears a seal when the trial is passed, and may evolve', async () => {
    open(makeKin({ level: 36, evolutions: [greatPath('ready')] }))
    expect(await screen.findByTestId('trial-passed')).toBeTruthy()
    expect(screen.getByTestId(`evolve-${DOLMENACE.id}`)).toBeTruthy()
    expect(screen.queryByTestId('start-trial')).toBeNull()
  })

  describe('and what is heard of it', () => {
    afterEach(() => vi.restoreAllMocks())

    it('stills the water once for whoever steps to it', async () => {
      const sounds = listen()
      open(makeKin({ level: 36, evolutions: [greatPath('nearly')] }), { 'POST roster/c1/trial': () => ({ body: { battle: makeBattle(), events: [] } }) })
      await click('start-trial')
      expect(sounds.count('stillWater')).toBe(1)
      expect(sounds.count('waxSeal')).toBe(0)
      expect(sounds.parts).toContain('rites')
    })

    it('presses the seal into the wax where it is seen to fall, and never after somebody has left', async () => {
      const sounds = listen()
      open(makeKin({ level: 36, evolutions: [greatPath('ready')] }))
      await screen.findByTestId('trial-passed')
      expect(sounds.all('waxSeal').map(({ delay }) => delay)).toEqual([160])
      cleanup()
      expect(sounds.all('waxSeal')[0]!.stopped).not.toBeNull()
    })
  })
})
