import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CareOutcome } from '@hollowtide/contracts'
import { createStore } from '../../app/store'
import { audio } from '../../audio/AudioManager'
import { mockApi, player, signedInHandlers } from '../../test/fixtures'
import { Joined, TeamWishes, useCare } from '.'
import { answerAt, companionAt, creatureAt, escape, open, playing, refusal, sent, without } from './testing'
import { doneToday, noteDone } from './today'
import { useNewDay } from './useNewDay'

function inApp() {
  const store = createStore()
  return { wrapper: ({ children }: { children: ReactNode }) => <Provider store={store}><MemoryRouter>{children}</MemoryRouter></Provider> }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useCare', () => {
  it.each([
    ['liked', 'rest', 34, 2, 'sleepy'], ['loved', 'rest', 36, 4, 'happy'], ['shy', 'pet', 33, 1, 'curious'], ['disliked', 'play', 32, 0, 'idle'], ['liked', 'talk', 60, 2, 'grow'],
  ] as const)('passes on %s after %s', async (outcome, act_, affinity, gained, call) => {
    mockApi({ 'POST roster/c1/care': () => ({ body: answerAt(affinity, { act: act_, outcome: outcome as CareOutcome, gained }) }) })
    const [onReact, onCall] = [vi.fn(), vi.fn()]
    const { result } = renderHook(() => useCare('c1', { onReact, onCall }), inApp())
    await act(async () => void (await result.current.doAct(act_)))
    expect(onReact).toHaveBeenCalledExactlyOnceWith(outcome, act_)
    expect(onCall).toHaveBeenCalledExactlyOnceWith(call)
    expect(result.current.doneToday).toEqual([act_])
  })

  it('keeps an answer to the one who gave it', async () => {
    mockApi({ 'POST roster/c1/care': () => ({ body: answerAt(34) }) })
    const { result, rerender } = renderHook(({ id }) => useCare(id), { ...inApp(), initialProps: { id: 'c1' } })
    await act(async () => void (await result.current.doAct('pet')))
    expect(result.current.answer?.text).toBe('It leans in.')
    rerender({ id: 'c2' })
    expect(result.current.answer).toBeNull()
    expect(result.current.doneToday).toEqual([])
  })
})

describe('what counted today', () => {
  it('is forgotten when the day ends', () => {
    noteDone('c1', 'pet', '2030-01-02T00:00:00.000Z')
    noteDone('c1', 'rest', '2030-01-02T00:00:00.000Z')
    expect(doneToday('c1')).toEqual(['pet', 'rest'])
    expect(doneToday('c1', Date.parse('2030-01-02T00:00:01.000Z'))).toEqual([])
  })

  it('survives a broken note', () => {
    localStorage.setItem('hollowtide.care', '{oops')
    expect(doneToday('c1')).toEqual([])
  })

  it('asks for new wishes once, just after the old ones end', () => {
    vi.useFakeTimers()
    const onNewDay = vi.fn()
    renderHook(() => useNewDay(new Date(Date.now() + 5000).toISOString(), onNewDay))
    vi.advanceTimersByTime(5000)
    expect(onNewDay).not.toHaveBeenCalled()
    vi.advanceTimersByTime(60_000)
    expect(onNewDay).toHaveBeenCalledOnce()
  })
})

describe('the wishes of the team', () => {
  const team = { ...player, loadout: ['c1', 'c2'] }

  it('shows everybody at a glance, and asks again where it failed', async () => {
    let broken = true
    mockApi({
      ...signedInHandlers, ...playing(team),
      'GET roster/c2/bond': () => (broken ? refusal('oops', 'No', 500) : { body: companionAt(32, { wishes: companionAt(32).wishes.map((wish) => ({ ...wish, granted: true })) }) }),
    })
    render(<TeamWishes />, inApp())
    expect((await screen.findByTestId('team-wish')).textContent).toContain('Would like a pat and a nap')
    expect(screen.getByTestId('team-wish').getAttribute('href')).toBe('/collection/c1?page=bond')
    broken = false
    fireEvent.click(await screen.findByText('Ask again'))
    expect(await screen.findByText('Has all it wished for')).toBeTruthy()
  })

  it('asks nobody until bonds are open', async () => {
    const calls = mockApi({ ...signedInHandlers, ...playing(without('bonds')) })
    render(<TeamWishes />, inApp())
    await waitFor(() => expect(sent(calls, 'GET player')).toHaveLength(1))
    await act(async () => {})
    expect(screen.queryByTestId('team-wishes')).toBeNull()
    expect(sent(calls, 'GET roster/c1/bond')).toHaveLength(0)
  })
})

describe('somebody joins', () => {
  const show = () => {
    const [onDone, jingle] = [vi.fn(), vi.spyOn(audio, 'jingle')]
    render(<Joined creature={creatureAt(0)} onDone={onDone} />, inApp())
    return { onDone, jingle }
  }

  it('comes out of the dusk by itself', () => {
    vi.useFakeTimers()
    const { jingle } = show()
    expect(screen.queryByTestId('joined-name')).toBeNull()
    act(() => void vi.advanceTimersByTime(1100))
    act(() => void vi.advanceTimersByTime(2300))
    expect(screen.getByTestId('joined-name').textContent).toContain('Testkin')
    expect(screen.getByRole('status').textContent).toBe('Testkin has joined you.')
    expect(jingle).toHaveBeenCalledExactlyOnceWith('caught')
  })

  it('skips first and closes second', async () => {
    const { onDone } = show()
    await escape('joined')
    expect(onDone).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(screen.getByTestId('joined-done'))
    fireEvent.click(screen.getByTestId('joined-done'))
    expect(onDone).toHaveBeenCalledOnce()
  })
})

describe('signs on a portrait', () => {
  const page = (affinity: number) => ({ 'GET roster': () => ({ body: { creatures: [creatureAt(affinity)], total: 1, page: 1, pageCount: 1 } }) })

  it('marks a Soulbound one with a wish', async () => {
    open(companionAt(410), page(410), '/collection')
    const tile = await screen.findByTestId('creature-tile')
    expect(await screen.findByTestId('tile-wish')).toBeTruthy()
    expect(screen.getByTestId('tile-gold')).toBeTruthy()
    const signs = [...tile.querySelectorAll('.tile-bond img')].map((icon) => icon.getAttribute('src'))
    expect(signs).toEqual(['/icons/rank/5.png', '/icons/nature/playful.png'])
  })

  it('stays plain and silent while the guide keeps them closed', async () => {
    const { calls } = open(companionAt(410), { ...page(32), ...playing(without('care', 'bonds')) }, '/collection')
    const tile = await screen.findByTestId('creature-tile')
    await act(async () => {})
    expect(tile.querySelector('.tile-bond')).toBeNull()
    expect(screen.queryByTestId('tile-gold')).toBeNull()
    expect(sent(calls, 'GET roster/c1/bond')).toHaveLength(0)
  })
})
