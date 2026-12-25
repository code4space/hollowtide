import { useState } from 'react'
import type { AlmanacMilestone, Balances, Resource } from '@hollowtide/contracts'
import { useClaimMilestoneMutation } from '../../../api/endpoints'
import { errorMessage } from '../../../api/errors'
import { audio } from '../../../audio/AudioManager'
import { resourceIcon, uiIcon } from '../../../lib/art'
import { RESOURCE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { toast } from '../../../ui/toast'

const gainsOf = (reward: Partial<Balances>) => Object.entries(reward).filter(([, amount]) => amount) as [Resource, number][]

const Reward = ({ reward }: { reward: Partial<Balances> }) => (
  <ul className="road-stop-reward">
    {gainsOf(reward).map(([resource, amount]) => (
      <li key={resource}>
        <Icon src={resourceIcon(resource)} label={RESOURCE_NAMES[resource]} />
        <span className="num">{amount.toLocaleString('en')}</span>
      </li>
    ))}
  </ul>
)

export function Milestones({ befriended, milestones }: { befriended: number; milestones: readonly AlmanacMilestone[] }) {
  const [claim, { isLoading }] = useClaimMilestoneMutation()
  const [claimed, setClaimed] = useState<number | null>(null)

  async function take({ at, reward }: AlmanacMilestone) {
    try {
      await claim(at).unwrap()
      audio.play('claim')
      setClaimed(at)
      toast(`${at} befriended. You packed ${gainsOf(reward).map(([resource, amount]) => `${amount.toLocaleString('en')} ${RESOURCE_NAMES[resource]}`).join(', ')}.`, { tone: 'good', icon: uiIcon('chest') })
    } catch (error) {
      toast(errorMessage(error), { tone: 'bad' })
    }
  }

  return (
    <ol className="road-stops" aria-label="Rewards along the road">
      {milestones.map((milestone) => {
        const { at, reward, state } = milestone
        return (
          <li key={at} className="road-stop" data-state={state} data-fresh={claimed === at}>
            <span className="road-stop-at"><strong>{at}</strong> befriended</span>
            <Reward reward={reward} />
            {state === 'ready' && <Button size="small" weight="primary" disabled={isLoading} onClick={() => void take(milestone)} aria-label={`Claim the reward for ${at} befriended`} data-testid={`almanac-milestone-${at}`}>Claim</Button>}
            {state === 'active' && <span className="road-stop-note">{at - befriended} to go</span>}
            {state === 'claimed' && <span className="road-stop-note"><Icon src={uiIcon('check')} /> Packed</span>}
            {claimed === at && <span className="road-stop-burst" aria-hidden>{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</span>}
          </li>
        )
      })}
    </ol>
  )
}
