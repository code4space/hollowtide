import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { BattleEvent } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { makeBattle, makeUnit } from '../../test/fixtures'
import type { BattleSpeed } from '../settings/settingsSlice'
import * as score from './score'
import { usePlayback } from './usePlayback'

const units = [makeUnit('hero', 0), makeUnit('foe', 1)]
const board = makeBattle({ units })
const later = (version: number) => makeBattle({ units, version })
const ultimate: BattleEvent[] = [
  { t: 'move', unit: 'hero', id: 'nova', name: 'Nova', target: 'foe', style: 'ultimate', element: 'ember' },
  { t: 'damage', unit: 'foe', by: 'hero', amount: 40, hp: 60, effect: 'normal', crit: false, source: 'hit' } as BattleEvent,
]
const stopped = vi.fn()

beforeEach(() => {
  vi.spyOn(score, 'playScore').mockReturnValue(stopped)
  stopped.mockClear()
})
afterEach(() => { vi.restoreAllMocks() })

const start = (speed: BattleSpeed = '1x') => {
  const hook = renderHook((now: BattleSpeed) => usePlayback(now), { initialProps: speed })
  act(() => hook.result.current.play(board, { battle: later(2), events: ultimate }))
  return hook
}

it('plays the music of an ultimate once, whatever happens to the speed', async () => {
  const { rerender } = start()
  await waitFor(() => expect(score.playScore).toHaveBeenCalledTimes(1), { timeout: 4000 })
  rerender('2x')
  await act(async () => {})
  expect(score.playScore).toHaveBeenCalledTimes(1)
  expect(stopped).not.toHaveBeenCalled()
})

it('breaks the music off when the player skips by speed', async () => {
  const { rerender, result } = start()
  await waitFor(() => expect(score.playScore).toHaveBeenCalled(), { timeout: 4000 })
  rerender('skip')
  await waitFor(() => expect(result.current.playing).toBe(false))
  expect(stopped).toHaveBeenCalled()
})

it('breaks it off when somebody else brings the board of another moment', async () => {
  const { result } = start()
  await waitFor(() => expect(score.playScore).toHaveBeenCalled(), { timeout: 4000 })
  act(() => result.current.catchUp(later(9)))
  expect(stopped).toHaveBeenCalled()
})

it('makes no sound twice when a rival moves while a scene still plays', async () => {
  const { result } = start()
  await waitFor(() => expect(result.current.frame?.sound).toBeTruthy(), { timeout: 4000 })
  const { frame } = result.current
  const play = vi.spyOn(audio, 'play')
  act(() => result.current.follow({ battle: later(3), events: [] }))
  expect(result.current.frame).toBe(frame)
  expect(play).not.toHaveBeenCalled()
})
