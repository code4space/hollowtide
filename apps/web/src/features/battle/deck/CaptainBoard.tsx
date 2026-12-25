import type { ReactNode } from 'react'
import type { CaptainView } from '@hollowtide/contracts'
import { captainIcon } from '../../../lib/art'
import { KeyCap } from '../../../ui/KeyCap'
import { Resolve } from './Resolve'

interface Props {
  captain: CaptainView
  spend: number
  children: ReactNode
}

// The player's own place in the fight
export function CaptainBoard({ captain: { resolve, most, spoken }, spend, children }: Props) {
  return (
    <section className="captain" aria-label="Captain" data-spoken={spoken} data-testid="captain-board">
      <div className="captain-head">
        <img className="captain-horn" src={captainIcon('horn')} alt="" width={32} height={32} draggable={false} />
        <h2>Captain</h2>
        {spoken && <p className="captain-note">Spoken this round</p>}
        <Resolve value={resolve} most={most} spend={spend} />
        <span className="move-key"><KeyCap name="c" /></span>
      </div>
      <div className="calls">{children}</div>
    </section>
  )
}
