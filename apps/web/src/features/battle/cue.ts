import type { Action, ShowCue } from './frame'

export function cueOf(action: Action, phase: ShowCue['phase'], at?: string, count?: number): ShowCue {
  return { id: action.skillId ?? '', element: action.element, caster: action.unit, target: action.targets[0], phase, at, count }
}
