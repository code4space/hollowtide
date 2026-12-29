import type { ReactNode } from 'react'
import { uiIcon } from '../../../../lib/art'
import { Icon } from '../../../../ui/Icon'
import { gainOf } from './gain'
import { Rolling } from './Rolling'
import './growthRows.css'

export interface GrowthRow { icon: string; label: string; from: string; to: string }

interface Props {
  rows: readonly GrowthRow[]
  label: string
  // The numbers run to where they are now
  rolls?: boolean
  children?: ReactNode
}

// Now, an arrow, and after. What is gained stands in green
export function GrowthRows({ rows, label, rolls = false }: Props) {
  return (
    <dl className="roost-growth" aria-label={label} data-rolls={rolls}>
      {rows.map(({ icon, label: name, from, to }, index) => {
        const gain = gainOf({ from, to })
        return (
          <div key={`${index} ${name}`}>
            <dt><Icon src={icon} size={16} />{name}</dt>
            <dd>
              <span className="roost-growth-now"><span className="sr-only">now </span>{from}</span>
              <Icon src={uiIcon('arrow')} size={16} />
              <b><span className="sr-only">then </span>{rolls ? <Rolling from={from} to={to} delay={index * 90} /> : to}</b>
              {gain && <em>{gain}</em>}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
