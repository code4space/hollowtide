import { beds } from './ambience/beds.ts'
import { LOOP_RATE, renderBed } from './ambience/loop.ts'
import { renderMoment } from './ambience/moments.ts'
import { RATE } from './engine/dsp.ts'
import { renderSong } from './engine/render.ts'
import type { Call, Form, JingleName, MomentName, Scene, ScoreName, SoundName } from './names.ts'
import { songs } from './score/index.ts'
import { jingles } from './score/jingles.ts'
import { renderSound } from './sounds/bank.ts'
import type { Part, UltimateId } from './sounds/ultimates/beats.ts'
import { renderUltimate } from './sounds/ultimates/index.ts'
import { renderVoice } from './voices/index.ts'

export type Job =
  | { kind: 'track'; name: ScoreName }
  | { kind: 'jingle'; name: JingleName }
  | { kind: 'sound'; name: SoundName }
  | { kind: 'ultimate'; id: UltimateId; part: Part }
  | { kind: 'voice'; form: Form; call: Call; variant: number; own: boolean }
  | { kind: 'bed'; name: Scene; part: 0 | 1 }
  | { kind: 'moment'; name: MomentName }

export interface Rendering {
  rate: number
  /** Mono or stereo samples. */
  channels: Float32Array[]
  danger: Float32Array | null
  storm: Float32Array | null
  /** Seconds per beat, zero for effects. */
  beat: number
  meter: number
}

const effect = (channels: Float32Array[], rate = RATE): Rendering => ({ rate, channels, danger: null, storm: null, beat: 0, meter: 0 })

export function perform(job: Job): Rendering {
  switch (job.kind) {
    case 'sound': return effect([renderSound(job.name)])
    case 'ultimate': return effect(renderUltimate(job.id, job.part))
    case 'voice': return effect(renderVoice(job.form, job.call, job.variant, job.own))
    case 'bed': return effect(renderBed(beds[job.name][job.part], `${job.name}${job.part}`), LOOP_RATE)
    case 'moment': return effect([renderMoment(job.name)])
    default: {
      const song = job.kind === 'track' ? songs[job.name] : jingles[job.name]
      const { rate, base, danger, storm, beat, meter } = renderSong(song, { loop: job.kind === 'track' })
      return { rate, channels: base, danger, storm, beat, meter }
    }
  }
}
