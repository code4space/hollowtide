import { describe, expect, it } from 'vitest'
import { RATE } from '../engine/dsp'
import { shortLoudness } from '../engine/master'
import { CALLS, FORMS, IDLES, type Call, type Form } from '../names'
import { renderVoice, TAKES, VOICES } from '../voices/index'
import { LONGEST, LOUDNESS } from '../voices/render'
import { distance, listen, mean, peak, rms, shareAbove, spectrum, type Impression } from './ear'

/** The calls that tell animals apart. */
export const TELLING: [call: Call, variant: number][] = [['idle', 0], ['idle', 1], ['happy', 0], ['attack', 0], ['skill', 0]]
/** Mean distance over the telling calls. */
export const gapBetween = (a: Impression[], b: Impression[]) => a.reduce((sum, call, i) => sum + distance(call, b[i]!), 0) / a.length
export const hear = (form: Form) => TELLING.map(([call, variant]) => listen(renderVoice(form, call, variant)[0]!))

// echo and the way across
const TAIL = 0.65
const BAND = 2.5
const SECOND_TAKE = 0.65
const EVERY_CALL = CALLS.flatMap((call) => Array.from({ length: call === 'idle' ? IDLES : 1 }, (_, variant) => ({ call, variant })))

/** Checks one call and returns what one ear hears of it. */
function check(form: Form, call: Call, variant: number, own: boolean) {
  const sides = renderVoice(form, call, variant, own)
  const name = `${form} ${call}${variant}`
  for (const samples of sides) {
    expect(peak(samples), `${name} peak`).toBeLessThanOrEqual(0.9)
    expect(Math.abs(mean(samples)), `${name} offset`).toBeLessThan(0.002)
    expect(Math.abs(samples[0]!) + Math.abs(samples.at(-1)!), `${name} ends`).toBeLessThan(0.02)
  }
  const near = sides[0]!
  const length = near.length / RATE
  expect(length, `${name} length`).toBeGreaterThan(0.1)
  expect(length, `${name} length`).toBeLessThanOrEqual(LONGEST[call] + TAIL)
  expect(rms(near), `${name} silence`).toBeGreaterThan(0.02)
  if (sides.length === 1) {
    const wanted = LOUDNESS + ((own ? TAKES[form]?.loud : undefined) ?? VOICES[form].loud ?? 0)
    expect(Math.abs(shortLoudness(near) - wanted), `${name} loudness`).toBeLessThan(BAND)
  }
  expect(shareAbove(spectrum(near), 8_000), `${name} harsh`).toBeLessThan(0.02)
  return near
}

/** Every call of one share of the creatures, so files can run side by side. */
export function checkVoices(part: number, parts: number) {
  describe('voices', () => {
    it.each(FORMS.filter((_, i) => i % parts === part))('%s is clean, even and short', (form) => {
      for (const { call, variant } of EVERY_CALL) check(form, call, variant, false)
    })
  })
}

export function checkSecondVoices(part: number, parts: number) {
  describe('second voices', () => {
    it.each(FORMS.filter((form, i) => i % parts === part && TAKES[form]))('%s is clean and a real second take', (form) => {
      const sounds = new Map(EVERY_CALL.map(({ call, variant }) => [`${call}${variant}`, check(form, call, variant, true)]))
      const second = TELLING.map(([call, variant]) => listen(sounds.get(`${call}${variant}`)!))
      expect(gapBetween(hear(form), second)).toBeGreaterThan(SECOND_TAKE)
    })
  })
}
