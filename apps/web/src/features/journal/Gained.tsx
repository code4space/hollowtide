import { Button } from '../../ui/Button'
import { RewardList } from '../../ui/RewardList'
import type { Claimed } from './useClaims'

const headline = (goals: string[]) => (goals.length > 1 ? `${goals.length} entries logged` : 'Collected')

export function Gained({ claimed, onClose }: { claimed: Claimed | null; onClose: () => void }) {
  return (
    <div className="log-till" role="status">
      {claimed && (
        <div key={claimed.id} className="pixel night panel log-receipt" data-testid="claim-result">
          <header>
            <h2>{headline(claimed.goals)}</h2>
            <Button tone="dark" size="small" onClick={onClose} data-testid="claim-close">Close</Button>
          </header>
          <p>{claimed.goals.join(', ')}</p>
          <RewardList balances={claimed.balances} />
          {claimed.titles.map((title) => <p key={title}>New title: <strong>{title}</strong></p>)}
        </div>
      )}
    </div>
  )
}
