import { RATE } from './engine/dsp.ts'
import { renderSong } from './engine/render.ts'
import type { JingleName, ScoreName, SoundName } from './names.ts'
import { songs } from './score/index.ts'
import { jingles } from './score/jingles.ts'
import { renderSound } from './sounds/bank.ts'

export type Job =
  | { kind: 'track'; name: ScoreName }
  | { kind: 'jingle'; name: JingleName }
  | { kind: 'sound'; name: SoundName }

export interface Rendering {
  rate: number
  /** Mono or stereo samples. */
  channels: Float32Array[]
  danger: Float32Array | null
  /** Seconds per beat, zero for effects. */
  beat: number
  meter: number
}

export function perform(job: Job): Rendering {
  if (job.kind === 'sound') {
    return { rate: RATE, channels: [renderSound(job.name)], danger: null, beat: 0, meter: 0 }
  }
  const song = job.kind === 'track' ? songs[job.name] : jingles[job.name]
  const { rate, base, danger, beat, meter } = renderSong(song, { loop: job.kind === 'track' })
  return { rate, channels: base, danger, beat, meter }
}
