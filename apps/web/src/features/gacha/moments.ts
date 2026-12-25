import type { Charm, EncounterView, ThrowResult } from '@hollowtide/contracts'
import { mannerFor, type Cue, type GuestLook } from './scene/cues'

export type Moment =
  | { phase: 'quiet' }
  | { phase: 'searching' }
  // A shape in the hollow, not yet named
  | { phase: 'stirring'; encounter: EncounterView; lasts: number }
  // Beat 0 is the flight
  | { phase: 'throwing'; encounter: EncounterView; charm: Charm; beat: number; lasts: number }
  | { phase: 'result'; encounter: EncounterView; charm: Charm; result: ThrowResult }

export const BEATS = 3

const TEMPO = {
  first: { search: 650, arrive: 1900, flight: 640, beat: 520 },
  again: { search: 0, arrive: 800, flight: 440, beat: 330 },
}
// The first one takes its time, later ones hurry
export const tempoFor = (done: number) => (done === 0 ? TEMPO.first : TEMPO.again)

export const isSecret = ({ phase }: Moment) => phase === 'searching' || phase === 'stirring'

// Who stands in the light right now
export function guestOf(moment: Moment, current: EncounterView | null): EncounterView | null {
  if (isSecret(moment)) return null
  if (moment.phase === 'throwing' || (moment.phase === 'result' && moment.result.caught)) return moment.encounter
  return current ?? (moment.phase === 'result' ? moment.encounter : null)
}

const lookOf = ({ id, species: { sprite, role, tier } }: EncounterView): GuestLook => ({ id, sprite, role, tier })

export function cueFor(moment: Moment, current: EncounterView | null): Cue {
  switch (moment.phase) {
    case 'quiet':
      return current ? { kind: 'here', guest: lookOf(current) } : { kind: 'empty' }
    case 'searching':
      return { kind: 'searching' }
    case 'stirring':
      return { kind: 'stirring', guest: lookOf(moment.encounter), lasts: moment.lasts }
    case 'throwing': {
      const { charm, beat, lasts, encounter } = moment
      return beat ? { kind: 'bond', guest: lookOf(encounter), charm, beat, lasts } : { kind: 'offered', guest: lookOf(encounter), charm, lasts }
    }
    case 'result': {
      const { encounter, charm, result } = moment
      const guest = lookOf(encounter)
      return result.caught ? { kind: 'friends', guest, charm } : { kind: 'refused', guest, charm, manner: mannerFor(encounter.id, encounter.failedThrows) }
    }
  }
}
