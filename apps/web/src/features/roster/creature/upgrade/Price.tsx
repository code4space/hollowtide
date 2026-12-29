import type { ReactNode } from 'react'
import { uiIcon } from '../../../../lib/art'
import { Icon } from '../../../../ui/Icon'
import { coinName, type Cost } from './costs'
import './price.css'

function Line({ cost: { coin, icon, amount, owned, missing } }: { cost: Cost }) {
  return (
    <li data-missing={missing > 0} data-testid={`price-${coin}`}>
      <Icon src={icon} />
      <span><b className="num">{amount}</b> {coinName(coin, amount)}</span>
      {owned !== undefined && (
        <small>
          {missing > 0 ? <>You have {owned}. <strong>{missing} short</strong></> : <><Icon src={uiIcon('check')} size={16} />You have {owned}</>}
        </small>
      )}
    </li>
  )
}

// What it takes, and what is there. Children say how to get the rest
export const Price = ({ costs, children }: { costs: readonly Cost[]; children?: ReactNode }) => (
  <div className="roost-price-box">
    <ul aria-label="What it takes">{costs.map((cost) => <Line key={cost.coin} cost={cost} />)}</ul>
    {children}
  </div>
)
