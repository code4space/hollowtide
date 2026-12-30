import type { LiveEvent } from '@hollowtide/contracts'
import type { AppDispatch } from '../app/store'
import { uiIcon } from '../lib/art'
import { toast } from '../ui/toast'
import { api } from './endpoints'
import { signedOut } from './session'

// A running fight or duel keeps its own state
const TOUCHED = ['Player', 'Gacha', 'Roster', 'Creature', 'Starter', 'Adventure', 'Journal', 'Almanac', 'Tower', 'Bond', 'Cove', 'Guide', 'Captain', 'Practice', 'Deep', 'Lineups', 'Mill', 'Account'] as const

export function hearOffice(dispatch: AppDispatch, { text, next }: Extract<LiveEvent, { t: 'office' }>) {
  if (next === 'leave') return void dispatch(signedOut(text ?? undefined))
  if (next === 'reload') return window.location.assign('/')
  dispatch(api.util.invalidateTags([...TOUCHED]))
  if (text) toast(text, { icon: uiIcon('waxSeal'), tone: 'good' })
}
