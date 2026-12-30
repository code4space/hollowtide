import { describe, expect, it } from 'vitest'
import { LOOKS } from '../../../stage/looks'
import { cuesOf } from './cues'
import { finaleOf } from './finale'
import { CALM_PROLOGUE, FACE_TO_FACE, isGreat, meetingAt, PROLOGUE, prologueOf } from './prologue'
import { BEATS, momentAt, stepAt } from './timeline'

const FRAME = 1 / 60
const frames = Array.from({ length: Math.ceil(PROLOGUE.end / FRAME) }, (_, index) => index * FRAME)

describe('the beginning of a great change', () => {
  it('belongs to the sixth tier and up', () => {
    expect([3, 5, 6, 7].map((tier) => isGreat({ tier } as Parameters<typeof isGreat>[0]))).toEqual([false, false, true, true])
    expect(prologueOf({ tier: 4 }, false)).toBe(0)
    expect(prologueOf({ tier: 6 }, false)).toBe(PROLOGUE.end)
    expect(prologueOf({ tier: 6 }, true)).toBe(CALM_PROLOGUE)
  })

  it('lets the reflection stand up before anybody walks', () => {
    expect(meetingAt(0)).toMatchObject({ rise: 0, walking: false, own: -1 })
    expect(meetingAt(PROLOGUE.stand)).toMatchObject({ rise: 1, walking: false })
    expect(FACE_TO_FACE).toMatchObject({ rise: 1, walking: false, own: -1, other: 1 })
  })

  it('leads them through each other and back into one', () => {
    const crossings = frames.slice(1).filter((t, index) => meetingAt(frames[index]!).own < 0 && meetingAt(t).own >= 0)
    expect(crossings).toHaveLength(1)
    expect(Math.max(...frames.map((t) => meetingAt(t).own))).toBeGreaterThan(0.99)
    expect(meetingAt(PROLOGUE.end).own).toBeCloseTo(0)
    expect(meetingAt(PROLOGUE.end).other).toBeCloseTo(0)
  })

  it('never jumps', () => {
    frames.slice(1).forEach((t, index) => {
      const [before, now] = [meetingAt(frames[index]!), meetingAt(t)]
      for (const key of ['own', 'other', 'rise', 'glide'] as const) expect(Math.abs(now[key] - before[key])).toBeLessThan(0.08)
    })
  })

  it('says nothing while it lasts', () => {
    for (const calm of [true, false]) expect(stepAt(-0.1, 3, calm)).toEqual({ named: false, news: 0, done: false })
  })
})

describe('the moment of a last form', () => {
  const LAST = ['breadnought', 'telescopard', 'nyumbra']
  it('is there for the three of them and for nobody else', () => {
    expect(LAST.every((sprite) => finaleOf(sprite))).toBe(true)
    expect(finaleOf('dolmenace')).toBeNull()
  })

  it('lets bread rise until it stands like everybody else', () => {
    const rise = finaleOf('breadnought')!.body!
    expect(rise(momentAt(BEATS.land + 0.01)).tall).toBeLessThan(0.55)
    expect(rise(momentAt(BEATS.land + 0.94)).tall).toBeCloseTo(1, 1)
    expect(rise(momentAt(BEATS.land + 2))).toEqual({})
    expect(rise(momentAt(1))).toEqual({})
  })

  it('has a sound of its own inside the rite', () => {
    const heard = (sprite: string) => cuesOf({ sprite, look: LOOKS.gale, news: 2, great: true, calm: false, begins: PROLOGUE.end })
    const plain = heard('dolmenace').map((cue) => JSON.stringify(cue))
    const own = LAST.map((sprite) => heard(sprite).filter((cue) => !plain.includes(JSON.stringify(cue))))
    expect(own.map((cues) => cues.length)).toEqual([1, 1, 1])
    expect(own.flat().every(({ at }) => at >= PROLOGUE.end + BEATS.swap)).toBe(true)
  })
})
