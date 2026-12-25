import { Button } from '../ui/Button'
import { Adrift } from './Adrift'

export function RouteError() {
  return (
    <Adrift>
      <div className="pixel panel state-box" role="alert">
        <h1>A plank gave way</h1>
        <p>This screen failed to load.</p>
        <Button tone="orange" onClick={() => window.location.assign('/')}>
          Back to the harbour
        </Button>
      </div>
    </Adrift>
  )
}
