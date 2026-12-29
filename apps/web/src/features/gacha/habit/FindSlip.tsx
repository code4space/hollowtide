import { useBack } from '../../../input'
import { Button } from '../../../ui/Button'
import { RewardList } from '../../../ui/RewardList'
import type { Find } from './useFind'

export function FindSlip({ find: { text, balances }, onPocket }: { find: Find; onPocket: () => void }) {
  useBack(onPocket)
  return (
    <section className="find-slip" aria-label="Something was lying there" data-testid="find">
      <p>{text}</p>
      <RewardList balances={balances} />
      <Button size="small" onClick={onPocket} data-focus-first data-testid="find-pocket">Into the pocket</Button>
    </section>
  )
}
