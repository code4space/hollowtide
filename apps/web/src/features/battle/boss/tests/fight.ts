import type { BattleEvent, BattleView } from '@hollowtide/contracts'
import { dive, momentOf, toPhase, viewOf, type Dive, type Fight } from '../../../../../tools/deep/fight'
import type { Frame } from '../../frame'
import { buildFrames } from '../../timeline'

export interface Scene { from: BattleView; events: BattleEvent[]; to: BattleView; after: Fight; frames: Frame[] }
export const HARROW: Dive = { id: 'harrowhull' }

export const at = (one: Dive, phase = 1): Fight => toPhase(dive(one).state, phase)
// The turns that bring such a move or event, played as the browser would
export function sceneWith(state: Fight, kind: string): Scene {
  const moment = momentOf(state, kind)
  if (!moment) throw new Error(`Nobody ever sees ${kind}`)
  const [from, to] = [viewOf(moment.ready), viewOf(moment.after)]
  return { from, to, after: moment.after, events: moment.events, frames: buildFrames(from, moment.events, to) }
}
