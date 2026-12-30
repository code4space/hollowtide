import { beforeAll, describe, expect, it } from 'vitest'
import { RATE } from '../engine/dsp'
import { FORMS, type Form } from '../names'
import { distance, listen, pitchTrack } from '../testing/ear'
import { renderVoice } from './index'

// their chords make the pitch tracker jump an octave
const CHORDS: Form[] = ['strandelope', 'auroray', 'tollgrim']
const TAIL = 0.65

const middle = (values: number[]) => values.toSorted((a, b) => a - b)[values.length >> 1]!

/** Semitones between the first and the last third, or null without a clear pitch. */
function fallOf(samples: Float32Array) {
  const track = pitchTrack(samples).filter((hz) => hz !== null)
  if (track.length < 6) return null
  const third = Math.floor(track.length / 3)
  return 12 * Math.log2(middle(track.slice(-third)) / middle(track.slice(0, third)))
}

describe('the last word of a beaten Familiar', () => {
  const calls = {} as Record<Form, Float32Array>
  beforeAll(() => {
    for (const form of FORMS) calls[form] = renderVoice(form, 'faint')[0]!
  }, 60_000)

  it('is a sigh, never a blip', () => {
    for (const form of FORMS) {
      expect(calls[form].length / RATE, form).toBeGreaterThanOrEqual(0.55)
      expect(calls[form].length / RATE, form).toBeLessThanOrEqual(1 + TAIL)
    }
  })

  it('sinks', () => {
    const falls = FORMS.filter((form) => !CHORDS.includes(form)).map((form) => [form, fallOf(calls[form])] as const)
    expect(falls.filter(([, fall]) => fall !== null).length).toBeGreaterThan(75)
    expect(falls.filter(([, fall]) => fall !== null && fall > -2)).toEqual([])
  })

  it('is not the cry of a hit', () => {
    for (const form of FORMS) expect(distance(listen(calls[form]), listen(renderVoice(form, 'hurt')[0]!)), form).toBeGreaterThan(0.7)
  })
})
