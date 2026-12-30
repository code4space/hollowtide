import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import type { Permission } from '@hollowtide/contracts/admin'
import { menuIcon, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { useSignOutMutation } from '../api/officeApi'
import { useMay, useSelf } from '../api/self'
import { ROLE_NAMES } from '../parts/names'
import { OwnPassword } from './OwnPassword'

const ROOMS: { to: string; label: string; icon: string; needs: Permission }[] = [
  { to: '/admin', label: 'Overview', icon: uiIcon('compass'), needs: 'players.read' },
  { to: '/admin/players', label: 'Players', icon: menuIcon('team'), needs: 'players.read' },
  { to: '/admin/audit', label: 'Records', icon: uiIcon('scroll'), needs: 'audit.read' },
  { to: '/admin/staff', label: 'Staff', icon: uiIcon('keys'), needs: 'staff.manage' },
]

export function Shell({ children }: { children: ReactNode }) {
  const { name, role } = useSelf()
  const may = useMay()
  const [signOut, { isLoading }] = useSignOutMutation()
  const [changing, setChanging] = useState(false)

  return (
    <div className="adm-shell" data-testid="adm-shell">
      <aside className="adm-side">
        <div className="adm-brand">
          <img src="/icons/logo-small.png" alt="Hollowtide" draggable={false} />
          <p className="type-label">Harbour Office</p>
        </div>
        <nav className="adm-nav" aria-label="Office">
          {ROOMS.filter(({ needs }) => may(needs)).map(({ to, label, icon }) => (
            <NavLink key={to} to={to} end={to === '/admin'} className="adm-room" data-testid={`adm-nav-${label.toLowerCase()}`}>
              <Icon src={icon} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="adm-me">
          <p><strong data-testid="adm-me">{name}</strong><span>{ROLE_NAMES[role]}</span></p>
          <div>
            <Button tone="dark" size="small" onClick={() => setChanging(true)} data-testid="adm-password-open">Password</Button>
            <Button tone="dark" size="small" disabled={isLoading} onClick={() => void signOut()} data-testid="adm-signout">Sign out</Button>
          </div>
        </div>
      </aside>
      <main className="adm-main">{children}</main>
      {changing && <OwnPassword onClose={() => setChanging(false)} />}
    </div>
  )
}
