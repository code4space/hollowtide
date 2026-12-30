import type { AccountStatus } from '@hollowtide/contracts'
import type { AdminAction, AdminRole } from '@hollowtide/contracts/admin'

export const ROLE_NAMES: Record<AdminRole, string> = { owner: 'Owner', manager: 'Manager', support: 'Support' }
export const ROLE_TEXTS: Record<AdminRole, string> = {
  owner: 'May do everything: reset players and look after the staff too.', manager: 'Gives and takes, unlocks, suspends and bans.', support: 'Reads everything and hands out reset codes, changes nothing else.',
}
export const STATUS_NAMES: Record<AccountStatus, string> = { active: 'Active', suspended: 'Suspended', banned: 'Banned' }
export const ACTION_NAMES: Record<AdminAction, string> = {
  resources: 'Purse', experience: 'Experience', 'familiar.give': 'Familiar given', 'familiar.edit': 'Familiar changed', 'familiar.remove': 'Familiar taken', 'familiar.return': 'Familiar returned', unlock: 'Unlock',
  status: 'Account status', recovery: 'Reset code', signout: 'Signed out', reset: 'Progress reset', restore: 'Progress restored',
  'admin.signin': 'Office sign-in', 'admin.refused': 'Sign-in refused', 'admin.setup': 'Office setup', 'admin.password': 'Office password', 'staff.add': 'Staff invited', 'staff.edit': 'Staff changed', 'staff.code': 'Staff code',
}
export const GRAVE: readonly AdminAction[] = ['familiar.remove', 'status', 'reset', 'restore', 'admin.refused', 'staff.edit']
