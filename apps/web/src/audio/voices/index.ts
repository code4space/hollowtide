import { hash, random } from '../engine/dsp.ts'
import type { Call, Form } from '../names.ts'
import { ARRIVALS } from './forms/arrivals.ts'
import { BLOOM } from './forms/bloom.ts'
import { DREAMS } from './forms/dreams.ts'
import { EMBER } from './forms/ember.ts'
import { FROST } from './forms/frost.ts'
import { GALE } from './forms/gale.ts'
import { GLOOM } from './forms/gloom.ts'
import { LUMEN } from './forms/lumen.ts'
import { SLEEPERS } from './forms/sleepers.ts'
import { SPARK } from './forms/spark.ts'
import { STONE } from './forms/stone.ts'
import { TIDE } from './forms/tide.ts'
import { VENOM } from './forms/venom.ts'
import { renderCall } from './render.ts'
import { retake, type Family, type Take, type Voice } from './voice.ts'

const FAMILIES: Family[] = [...TIDE, ...EMBER, ...BLOOM, ...GALE, ...STONE, ...SPARK, ...FROST, ...VENOM, ...GLOOM, ...LUMEN, ...DREAMS, ...ARRIVALS, ...SLEEPERS]

export const VOICES = Object.assign({}, ...FAMILIES.map(({ forms }) => forms)) as Record<Form, Voice>

export const TAKES = Object.fromEntries(
  FAMILIES.flatMap(({ forms, own }) => Object.keys(forms).map((form) => [form, own])),
) as Record<Form, Take | undefined>

/** One call as mono samples, or stereo when the voice moves about. */
export function renderVoice(form: Form, call: Call, variant = 0, own = false): Float32Array[] {
  const take = own ? TAKES[form] : undefined
  const voice = take ? retake(VOICES[form], take) : VOICES[form]
  return renderCall(voice, call, variant, random(hash(`${form} ${call}${variant}`)))
}
