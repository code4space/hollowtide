import type { CommandId, ShiftView, SynergyView } from '@hollowtide/contracts'
import { commandIcon, uiIcon } from '../../../lib/art'
import { shiftIcon } from '../dossier/shiftArt'

const isKnown = (kind: SynergyView['kind']): kind is Extract<SynergyView['kind'], ShiftView['kind']> => kind !== 'trait' && kind !== 'command'
export function synergyIcon({ kind, icon }: Pick<SynergyView, 'kind' | 'icon'>): string {
  if (kind === 'command' && icon) return commandIcon(icon as CommandId)
  return isKnown(kind) ? shiftIcon({ kind, icon: icon as ShiftView['icon'] }) : uiIcon('paw')
}
