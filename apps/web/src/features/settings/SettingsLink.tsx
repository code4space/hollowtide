import { Link } from 'react-router-dom'
import { useGetAccountQuery } from '../../api/endpoints'
import { menuIcon } from '../../lib/art'
import { Icon } from '../../ui/Icon'
import { needsCare } from './needsCare'

export function SettingsLink() {
  const { data } = useGetAccountQuery()
  const waits = data ? needsCare(data.recovery) : false
  return (
    <Link className="btn btn-dark btn-icon" to="/settings" aria-label={waits ? 'Settings. Your recovery codes need a look' : 'Settings'} data-testid="nav-settings">
      <Icon src={menuIcon('settings')} />
      {waits && <span className="badge-count" aria-hidden>!</span>}
    </Link>
  )
}
