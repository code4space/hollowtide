import { beforeAll, describe, expect, it } from 'vitest'
import { hash, random } from '../engine/dsp'
import { FORMS, SLEEPER_FORMS } from '../names'
import { distance, listen, type Impression } from '../testing/ear'
import { gapBetween, hear, TELLING } from '../testing/voiceChecks'
import { TAKES, VOICES } from './index'
import { renderCall } from './render'

const APART = 0.88
const SAME = 0.7

describe('likeness of voices', () => {
  const heard = {} as Record<(typeof FORMS)[number], Impression[]>
  beforeAll(() => {
    for (const form of FORMS) heard[form] = hear(form)
  }, 120_000)

  it('gives every creature a voice, and all but the wardens and the Sleepers a second one', () => {
    expect(Object.keys(VOICES).sort()).toEqual([...FORMS].sort())
    const single = FORMS.filter((form) => !TAKES[form])
    expect(single.sort()).toEqual([...SLEEPER_FORMS, 'murkmother', 'slagmaw', 'thalassar', 'tollgrim', 'vanegloria'].sort())
  })

  it('never has two creatures that sound too alike', () => {
    const close = FORMS.flatMap((form, i) => FORMS.slice(i + 1).flatMap((other) => {
      const gap = gapBetween(heard[form], heard[other])
      return gap < APART ? [`${form} and ${other}: ${gap.toFixed(2)}`] : []
    }))
    expect(close).toEqual([])
  })

  it('knows the same animal when it says the same thing again', () => {
    for (const form of FORMS.filter((_, i) => i % 6 === 0)) {
      const again = TELLING.map(([call, variant]) => listen(renderCall(VOICES[form], call, variant, random(hash(`${form} again ${call}${variant}`)))[0]!))
      expect(gapBetween(heard[form], again), form).toBeLessThan(SAME)
    }
  })

  it('has idle calls that differ', () => {
    for (const form of FORMS) expect(distance(heard[form][0]!, heard[form][1]!), form).toBeGreaterThan(0.15)
  })
})
