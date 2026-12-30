import { describe, expect, it } from 'vitest'
import type { Form } from '../names'
import { envelopeOf, listen } from '../testing/ear'
import { renderVoice, VOICES } from './index'

const FAMILIES: [young: Form, old: Form][] = [
  ['crumbino', 'breadnought'], ['chimlet', 'fumigator'], ['aspicle', 'cobrrra'], ['chinchillow', 'eiderdowager'], ['stingalong', 'scorpylon'],
  ['monocalf', 'telescopard'], ['waddlet', 'mallardroit'], ['jouley', 'wombattery'], ['nyaminyut', 'nyumbra'],
]

describe('the newcomers', () => {
  it.each(FAMILIES)('%s grows up into %s: the same words, deeper and slower', (young, old) => {
    expect(VOICES[old].pitch).toBeLessThan(VOICES[young].pitch * 0.6)
    expect(VOICES[old].pace ?? 1).toBeLessThan(VOICES[young].pace ?? 1)
    expect(Object.keys(VOICES[old].sounds)).toEqual(expect.arrayContaining(Object.keys(VOICES[young].sounds)))
    const colour = (form: Form) => listen(renderVoice(form, 'happy')[0]!).colour
    expect(colour(old)).toBeLessThan(colour(young) + 0.3)
  })

  it('lets the reflection of an Egretful answer, softer', () => {
    const levels = envelopeOf(renderVoice('egretful', 'idle')[0]!)
    const answer = levels.slice(Math.round(levels.length * 0.35), Math.round(levels.length * 0.6))
    expect(Math.max(...answer)).toBeGreaterThan(0.08)
    expect(Math.max(...answer)).toBeLessThan(0.6)
  })
})
