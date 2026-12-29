import type { Balances, MillView, Resource } from '@hollowtide/contracts'
import { useRaiseMillMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { emblemOf, resourceIcon } from '../../../lib/art'
import { RESOURCE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { ErrorAlert } from '../../../ui/states'

interface Props { upgrade: NonNullable<MillView['upgrade']>; balances: Balances; onRaised: (level: number) => void; onClose: () => void }

const pricesOf = (cost: Partial<Balances>) => Object.entries(cost) as [Resource, number][]

export function RaiseSheet({ upgrade: { level, cost, brings }, balances, onRaised, onClose }: Props) {
  const [raise, raising] = useRaiseMillMutation()
  const prices = pricesOf(cost)
  const missing = prices.filter(([resource, price]) => balances[resource] < price)

  async function mend() {
    const raised = await raise()
    if (raised.error) return
    audio.jingle('unlocked')
    onRaised(raised.data.level)
  }

  return (
    <Modal title="Mend the mill" onClose={onClose} testId="mill-raise">
      <div className="mill-raise-head">
        <Icon src={emblemOf('mill', true)} size={64} />
        <div>
          <p className="type-label">Level {level} brings</p>
          <ul className="mill-brings">{brings.map((gift) => <li key={gift}>{gift}</li>)}</ul>
        </div>
      </div>
      <ul className="mill-prices">
        {prices.map(([resource, price]) => {
          const short = price - balances[resource]
          return (
            <li key={resource} data-short={short > 0 || undefined}>
              <Icon src={resourceIcon(resource)} size={32} />
              <strong>{price} {RESOURCE_NAMES[resource]}</strong>
              <span>{short > 0 ? `You have ${balances[resource]}, ${short} to go` : `You have ${balances[resource]}`}</span>
            </li>
          )
        })}
      </ul>
      <ErrorAlert error={raising.error} />
      <Button weight="primary" size="big" disabled={missing.length > 0 || raising.isLoading} onClick={() => void mend()} data-focus-first data-testid="mill-mend">
        {raising.isLoading ? 'Hammering...' : missing.length ? 'Not enough yet' : 'Mend it'}
      </Button>
    </Modal>
  )
}
