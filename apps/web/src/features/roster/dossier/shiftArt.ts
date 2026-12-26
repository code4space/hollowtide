import type { Element, LinkView, Role, ShiftView, TalentId } from '@hollowtide/contracts'
import { conditionIcon, elementIcon, reactionIcon, roleIcon, uiIcon, weatherIcon } from '../../../lib/art'
import { ELEMENTS, ROLES } from '../../../lib/game'
import { TALENTS } from '../talents'

const isRole = (icon: string): icon is Role => ROLES.includes(icon as Role)
const isElement = (icon: string): icon is Element => ELEMENTS.includes(icon as Element)
const isTalent = (icon: string): icon is TalentId => icon in TALENTS

const PLAIN: Record<ShiftView['kind'], string> = {
  bonus: 'flag', reaction: 'refresh', gain: 'plus', weather: 'compass', covers: 'target', talent: 'paw', worry: 'skull',
}

export function shiftIcon({ kind, icon }: Pick<ShiftView, 'kind' | 'icon'> | Pick<LinkView, 'kind' | 'icon'>): string {
  if (!icon) return uiIcon(PLAIN[kind])
  if (kind === 'reaction') return reactionIcon(icon as Parameters<typeof reactionIcon>[0])
  if (kind === 'weather') return weatherIcon(icon as Parameters<typeof weatherIcon>[0])
  if (kind === 'gain') return conditionIcon(icon as Parameters<typeof conditionIcon>[0])
  if (isRole(icon)) return roleIcon(icon)
  if (isElement(icon)) return elementIcon(icon)
  return isTalent(icon) ? TALENTS[icon].icon : uiIcon(PLAIN[kind])
}
export const signed = (value: number) => (value > 0 ? `+${value}` : `\u2212${Math.abs(value)}`)
export const listed = (names: readonly string[]) => names.join(', ').replace(/, ([^,]*)$/, ' and $1')
