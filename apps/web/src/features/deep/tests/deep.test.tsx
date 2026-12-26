import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { DeepView } from '@hollowtide/contracts'
import { makeBattle, player } from '../../../test/fixtures'
import { mockCrew } from '../../../test/crew'
import { renderApp } from '../../../test/renderApp'
import { diveFrom, goalOf, moodOf } from '../sleepers'
import { depths, farOff, makeDeep, makeSleeper, restless, settled } from './deepView'

function open(path: string, deep: DeepView, more: Parameters<typeof mockCrew>[1] = {}) {
  const calls = mockCrew(['a', 'b', 'c'], { 'GET deep': () => ({ body: deep }), 'GET battles/active': () => ({ body: { battle: null } }), ...more })
  return { ...renderApp(path), calls }
}

describe('who sleeps how', () => {
  it('tells them apart', () => {
    expect([farOff, makeSleeper(), settled].map((one) => moodOf(one, null))).toEqual(['locked', 'awake', 'asleep'])
    expect([moodOf(settled, restless), moodOf(settled, { ...restless, done: true })]).toEqual(['restless', 'asleep'])
  })
  it('points to the next depth, or to the last one', () => {
    expect([0, 1, 3].map((beaten) => goalOf(makeSleeper({ depths: depths(beaten as 0) })).depth)).toEqual([1, 2, 3])
  })
  it('never lets anybody choose a team for a depth that is shut', () => {
    expect(diveFrom(null, settled, null)).toBeNull()
    expect(diveFrom('1', farOff, null)).toBeNull()
    expect([diveFrom('1', settled, null), diveFrom('restless', settled, restless), diveFrom('restless', settled, null)]).toEqual([1, 'restless', 3])
    expect(diveFrom('3', makeSleeper(), null)).toBe(1)
  })
})

describe('the way down', () => {
  it('shows everybody, and what opens those out of reach', async () => {
    open('/deep', makeDeep())
    const near = await screen.findByTestId('cavern-harrowhull')
    expect(within(near).getByTestId('visit-harrowhull').getAttribute('href')).toBe('/deep/harrowhull')
    const far = screen.getByTestId('cavern-tempesteel')
    expect(far.dataset.mood).toBe('locked')
    expect(far.textContent).toContain('Finish The Vane Stacks')
    expect(within(far).queryByTestId('visit-tempesteel')).toBeNull()
    expect(screen.getByTestId('deep-notice').textContent).toContain('Nobody is lost')
  })

  it('pins up who is restless this week, until that is settled', async () => {
    open('/deep', makeDeep({ sleepers: [settled], restless }))
    const notice = await screen.findByTestId('deep-notice')
    expect(notice.textContent).toContain('Thin Ice')
    expect(within(notice).getByTestId('restless-dive').getAttribute('href')).toBe('/deep/harrowhull?dive=restless')
  })

  it('says so once it is settled', async () => {
    open('/deep', makeDeep({ sleepers: [settled], restless: { ...restless, done: true } }))
    expect((await screen.findByTestId('deep-notice')).textContent).toContain('lies still again')
    expect(screen.queryByTestId('restless-dive')).toBeNull()
  })

  it('raises a flag, and takes it in again', async () => {
    const jack = { id: 'harrowhull' as const, name: 'The Torn Jack', gilded: false }
    let deep = makeDeep({ sleepers: [settled, farOff], flags: [jack] })
    const sent: unknown[] = []
    open('/deep', deep, {
      'PUT deep/flag': (body) => {
        sent.push(body)
        deep = { ...deep, flag: (body as { flag: DeepView['flag'] }).flag }
        return { body: deep }
      },
    })
    const pole = await screen.findByTestId('fly-harrowhull')
    expect(screen.queryByTestId('fly-tempesteel')).toBeNull()
    fireEvent.click(pole)
    await waitFor(() => expect(screen.getByTestId('fly-harrowhull').getAttribute('aria-pressed')).toBe('true'))
    expect(screen.getByTestId('deep-notice').textContent).toContain('You fly The Torn Jack')
    fireEvent.click(screen.getByTestId('fly-harrowhull'))
    await waitFor(() => expect(sent).toEqual([{ flag: 'harrowhull' }, { flag: null }]))
  })
})

describe('face to face', () => {
  it('shows what is known, and leaves the rest open', async () => {
    open('/deep/harrowhull', makeDeep())
    expect((await screen.findByTestId('choose-1')).getAttribute('href')).toBe('/deep/harrowhull?dive=1')
    expect(screen.queryByTestId('choose-2')).toBeNull()
    expect(screen.getByTestId('depth-2').textContent).toContain('Something else first')
    const lines = within(screen.getByTestId('notes')).getAllByRole('listitem')
    expect(lines.map((line) => line.dataset.empty)).toEqual(['false', 'true'])
    expect(screen.getByText('And then?')).toBeTruthy()
    expect(screen.getByTestId('dream').dataset.joined).toBe('false')
  })

  it('keeps a settled one open for more, with the best rounds', async () => {
    open('/deep/harrowhull', makeDeep({ sleepers: [settled], restless }))
    expect((await screen.findByTestId('depth-1')).textContent).toContain('settled in 10 rounds')
    expect(screen.getByTestId('choose-restless').getAttribute('href')).toBe('/deep/harrowhull?dive=restless')
    expect(screen.getByTestId('dream').textContent).toContain('Inkeeper')
  })

  it('begins at its top, and so do the divers, but not a change of depth', async () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const { router } = open('/deep/harrowhull', makeDeep({ sleepers: [settled] }))
    fireEvent.click(await screen.findByTestId('choose-1'))
    await screen.findByTestId('screen-divers')
    const before = scroll.mock.calls.length
    expect(before).toBeGreaterThanOrEqual(2)
    fireEvent.click(await screen.findByTestId('dive-2'))
    await waitFor(() => expect(router.state.location.search).toBe('?dive=2'))
    expect(scroll).toHaveBeenCalledTimes(before)
    scroll.mockRestore()
  })
  it('offers no dive to one out of reach, however the address reads', async () => {
    open('/deep/tempesteel?dive=1', makeDeep())
    expect(await screen.findByText('Finish The Vane Stacks')).toBeTruthy()
    expect(screen.queryByTestId('dive')).toBeNull()
  })

  it('knows nobody by a wrong name', async () => {
    open('/deep/kraken', makeDeep())
    expect(await screen.findByText('Nothing by that name sleeps here')).toBeTruthy()
  })
})

describe('the divers', () => {
  const dive = async (path: string, deep: DeepView) => {
    const sent: unknown[] = []
    const { router } = open(path, deep, { 'POST deep/fights': (body) => { sent.push(body); return { body: { battle: makeBattle({ mode: 'deep' }), events: [] } } } })
    fireEvent.click(await screen.findByTestId('dive'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/battle'))
    return sent
  }
  it('are chosen from everybody, and looking around keeps the dive', async () => {
    const { router } = open('/deep/harrowhull', makeDeep())
    fireEvent.click(await screen.findByTestId('choose-1'))
    const only = await screen.findByTestId('quick-team')
    expect(only.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(only)
    await waitFor(() => expect(router.state.location.search).toBe('?dive=1&team=1'))
    expect(screen.getByTestId('screen-divers')).toBeTruthy()
  })
  it('go down with the team of last time', async () => {
    expect(await dive('/deep/harrowhull?dive=1', makeDeep())).toEqual([{ sleeperId: 'harrowhull', depth: 1, creatureIds: ['a', 'b', 'c'] }])
  })
  it('say when they go for the restless one', async () => {
    expect(await dive('/deep/harrowhull?dive=restless', makeDeep({ sleepers: [settled], restless }))).toEqual([{ sleeperId: 'harrowhull', depth: 2, creatureIds: ['a', 'b', 'c'], restless: true }])
  })
  it('change their mind about the depth', async () => {
    const { router } = open('/deep/harrowhull?dive=1', makeDeep({ sleepers: [settled] }))
    fireEvent.click(await screen.findByTestId('dive-3'))
    await waitFor(() => expect(router.state.location.search).toBe('?dive=3'))
  })
  it('wait while another battle is open', async () => {
    open('/deep/harrowhull?dive=1', makeDeep(), { 'GET battles/active': () => ({ body: { battle: makeBattle() } }) })
    expect(await screen.findByTestId('resume-battle')).toBeTruthy()
    expect(await screen.findByTestId<HTMLButtonElement>('dive')).toHaveProperty('disabled', true)
  })
})

it('flies the flag beside the name of its captain', async () => {
  const captain = { ...player, flag: { id: 'harrowhull' as const, name: 'The Torn Jack', gilded: true } }
  mockCrew([], { 'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: captain } }), 'GET player': () => ({ body: captain }) })
  renderApp('/')
  expect((await screen.findByTestId('flag-harrowhull')).getAttribute('aria-label')).toBe('Flies The Torn Jack, with gold thread')
})
