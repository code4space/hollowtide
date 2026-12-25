import { Link } from 'react-router-dom'
import { nodeIcon } from '../lib/art'
import { Icon } from '../ui/Icon'
import { Screen } from '../ui/Screen'
import './app.css'

export function NotFound() {
  return (
    <Screen title="Lost" testId="screen-not-found">
      <div className="pixel panel adrift">
        <Icon src={nodeIcon('unknown')} size={64} />
        <h2>Nothing but wet sand here</h2>
        <p>The chart shows no such place.</p>
        <Link className="btn btn-yellow" to="/">
          Back to the harbour
        </Link>
      </div>
    </Screen>
  )
}
