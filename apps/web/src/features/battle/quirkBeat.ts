import type { BattleEvent, BattleView, QuirkDeed } from '@hollowtide/contracts'
import type { Beat, EffectKind, SoundCue } from './frame'
import { unitName } from './state'

type QuirkEvent = Extract<BattleEvent, { t: 'quirk' }>
interface Show { duration: number; sounds: SoundCue[]; effect?: EffectKind }

const SHOWS: Record<QuirkDeed, Show> = {
  silenced: { duration: 420, sounds: [{ name: 'quirkShout', pitch: 0.7 }], effect: 'sink' },
  steps: { duration: 300, sounds: [{ name: 'quirkStep' }] },
  grows: { duration: 420, sounds: [{ name: 'quirkGrow' }], effect: 'rise' },
  cools: { duration: 260, sounds: [{ name: 'strikeTide', level: 0.6 }], effect: 'sink' },
  runs: { duration: 460, sounds: [{ name: 'quirkRun' }] },
  saves: { duration: 260, sounds: [{ name: 'quirkSpill', level: 0.5, pitch: 1.25 }] },
  spends: { duration: 460, sounds: [{ name: 'quirkSpill' }, { name: 'quirkShout', delay: 120 }], effect: 'rise' },
  spills: { duration: 460, sounds: [{ name: 'quirkSpill', pitch: 0.9 }], effect: 'coins' },
  copies: { duration: 420, sounds: [{ name: 'quirkCopy' }] },
}

// Every step of a temper sounds a little higher
const heat = ({ quirk: { gauge } }: QuirkEvent) => (gauge ? 0.9 + 0.14 * gauge.value : 1)

export function quirkBeat(event: QuirkEvent, battle: BattleView): Beat {
  const { unit, deed, text, quirk, other } = event
  const { duration, sounds, effect } = SHOWS[deed]
  return {
    message: `${unitName(battle, unit)}, ${quirk.name}: ${text}.`,
    habit: { unit, id: quirk.id, name: quirk.name, text, deed },
    guards: deed === 'steps' && other ? { unit, for: other } : undefined,
    sounds: deed === 'grows' ? sounds.map((cue) => ({ ...cue, pitch: heat(event) })) : sounds,
    effects: effect && [{ kind: effect, to: [unit] }],
    duration,
  }
}
