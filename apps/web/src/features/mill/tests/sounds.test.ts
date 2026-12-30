import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { audio, STILL } from '../../../audio/AudioManager'
import { listen } from '../../../test/heard'
import { whoIs } from '../../../life/who'
import { MillCrew } from '../scene/crew'
import type { HandKit, Posted } from '../scene/hand'
import { keeperAt, mothAt } from '../scene/keepers'
import { PLANS } from '../scene/plan'
import { MillSounds } from '../scene/sounds'
import type { MillStage } from '../scene/stage'
import { useMillTime } from '../scene/useMillStage'
import { pupil, second } from './millView'

const FRAME = 1 / 30
const post = (who: typeof pupil, program: Posted['program'] = 'wheel'): Posted => ({
  id: `s-${who.id}`, program, ready: false, element: who.species.elements[0]!, being: { id: who.id, sprite: who.species.sprite, who: whoIs(who) },
})

let heard: ReturnType<typeof listen>
beforeEach(() => { heard = listen() })
afterEach(() => vi.restoreAllMocks())

// The crew, and what is heard of it, without the painting
function open(posted: Posted[]) {
  const sounds = new MillSounds()
  const kit = { sheets: { heightOf: () => 60 }, bits: { mark: vi.fn() }, panOf: () => 0, sing: () => sounds.sing(0) } as unknown as HandKit
  const crew = new MillCrew(kit)
  crew.invite(posted, PLANS.wide, false)
  let time = 0
  const run = (seconds: number, calm = false) => {
    for (const end = time + seconds; time < end;) {
      time += FRAME
      crew.step(FRAME, PLANS.wide, calm)
      sounds.follow({ time, rolling: crew.rolling, calm, moth: -0.5, keeper: 0.5 })
    }
  }
  return { crew, sounds, run }
}

describe('the wheel', () => {
  it('is heard while somebody walks on it, at their pace', () => {
    const { crew, run } = open([post(pupil)])
    run(5)
    expect(heard.looping()).toEqual(['millWheel'])
    const [wheel] = heard.all('millWheel')
    expect(wheel!.paces.at(-1)).toBeCloseTo(crew.rolling / 40, 1)
  })

  it('comes to rest once when the last one leaves, before the picture stands still', () => {
    const { crew, run } = open([post(pupil)])
    run(3)
    crew.invite([], PLANS.wide, false)
    run(1)
    expect(crew.turning).toBe(true)
    run(9)
    expect(crew.turning).toBe(false)
    expect(heard.looping()).toEqual([])
    expect(heard.count('millRest')).toBe(1)
    expect(heard.count('millWheel')).toBe(1)
  })

  it('turns again for the next one', () => {
    const { crew, run } = open([post(pupil)])
    run(1)
    crew.invite([], PLANS.wide, false)
    run(9)
    crew.invite([post(second)], PLANS.wide, false)
    run(20)
    expect(heard.looping()).toEqual(['millWheel'])
    expect(heard.count('millWheel')).toBe(2)
  })

  it('stands still without a word for calm eyes', () => {
    const { run } = open([post(pupil)])
    run(1)
    run(40, true)
    expect(heard.looping()).toEqual([])
    expect(heard.names()).toEqual(['millWheel'])
  })

  it('joins in once there may be sound', () => {
    vi.mocked(audio.loop).mockReturnValue(STILL)
    const { run } = open([post(pupil)])
    run(1)
    heard = listen()
    run(1)
    expect(heard.looping()).toEqual(['millWheel'])
    expect(heard.count('millWheel')).toBe(1)
  })
})

describe('the small sounds of the yard', () => {
  it('come seldom, and only while the picture shows them', () => {
    const { run } = open([post(pupil)])
    run(132)
    expect(heard.count('oilCan')).toBe(8)
    expect(heard.count('grumble')).toBe(2)
    expect(mothAt(7.72, true)).toBe('moth-oil-1')
    expect(keeperAt(11.2, true)).toContain('ears')
  })

  it('leave nine seconds between two songs, however many sing', () => {
    const { run } = open([post(pupil, 'songs'), post(second, 'songs')])
    run(28)
    expect(heard.count('beamHum')).toBeGreaterThan(1)
    expect(heard.count('beamHum')).toBeLessThanOrEqual(4)
    expect(heard.looping()).toEqual([])
  })
})

it('falls silent with the screen', () => {
  const stage = { calm: false, step: vi.fn(), draw: vi.fn(), leave: vi.fn() } as unknown as MillStage
  const { unmount } = renderHook(() => useMillTime(stage, () => undefined))
  expect(stage.leave).not.toHaveBeenCalled()
  unmount()
  expect(stage.leave).toHaveBeenCalledOnce()
  const { sounds, run } = open([post(pupil)])
  run(8)
  sounds.stop()
  expect(heard.heard.every(({ stopped }) => stopped !== null)).toBe(true)
})
