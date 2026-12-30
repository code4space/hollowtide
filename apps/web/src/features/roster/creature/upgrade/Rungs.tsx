import type { ReactNode } from 'react'
import { uiIcon } from '../../../../lib/art'
import { Icon } from '../../../../ui/Icon'
import './rungs.css'

export interface Rung { key: string | number; icon: string; name: string; text: string; at: string; reached: boolean; next?: boolean }

const SPOKEN = { reached: 'Yours: ', ahead: 'Still ahead: ' }

// Everything that opens along a way, with where it opens
export const Rungs = ({ rungs, label, children }: { rungs: readonly Rung[]; label: string; children?: ReactNode }) => (
  <ol className="roost-rungs" aria-label={label}>
    {rungs.map(({ key, icon, name, text, at, reached, next }) => (
      <li key={key} data-reached={reached} data-next={next || undefined} data-testid={`rung-${key}`}>
        <Icon src={icon} />
        <span><span className="sr-only">{SPOKEN[reached ? 'reached' : 'ahead']}</span><b>{name}</b> <span>{text}.</span></span>
        <small>{reached ? <Icon src={uiIcon('check')} size={16} label="reached" /> : at}</small>
      </li>
    ))}
    {children}
  </ol>
)
