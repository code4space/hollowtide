import type { ErrandView } from '@hollowtide/contracts'
import { bondIcon, uiIcon } from '../../lib/art'
import { Bar } from '../../ui/Bar'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { ErrorAlert } from '../../ui/states'

interface Props { errand: ErrandView; busy: boolean; error: unknown; onFinish: () => void }

export function Errand({ errand: { title, text, progress, target, state, daily }, busy, error, onFinish }: Props) {
  return (
    <div className="bond-errand" data-state={state} data-testid="bond-errand">
      <Icon src={bondIcon('errand')} size={48} />
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
        {state === 'active' && (
          <div className="bond-errand-way">
            <Bar label={title} value={progress} max={target} />
            <span className="num">{progress} of {target}{daily && ' days'}</span>
          </div>
        )}
        {state === 'ready' && <Button weight="primary" disabled={busy} onClick={onFinish} data-testid="finish-errand">Tell it that it is done</Button>}
        {state === 'done' && <p className="bond-errand-done"><Icon src={uiIcon('check')} /> Done, and not forgotten.</p>}
        <ErrorAlert error={error} />
      </div>
    </div>
  )
}
