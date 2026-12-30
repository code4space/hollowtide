import type { AccountStatus } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { STATUS_NAMES } from './names'

const ICONS: Record<AccountStatus, string> = { active: 'check', suspended: 'clock', banned: 'close' }

export function Standing({ status, online = false }: { status: AccountStatus; online?: boolean }) {
  return (
    <span className="adm-standing">
      <span className="adm-pill" data-status={status}><Icon src={uiIcon(ICONS[status])} size={16} />{STATUS_NAMES[status]}</span>
      {online && <span className="adm-pill" data-status="online">Online</span>}
    </span>
  )
}
