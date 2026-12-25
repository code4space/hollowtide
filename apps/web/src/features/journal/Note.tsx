import type { CSSProperties } from 'react'
import type { GoalView } from '@hollowtide/contracts'
import { RewardList } from '../../ui/RewardList'
import { ClaimButton, Logged, Progress } from './parts'
import type { Claims } from './useClaims'

const PAPERS = ['note', 'sky', 'leaf', 'rose'] as const
const BUTTONS = ['red', 'brass', 'blue', 'green'] as const

interface Props { goal: GoalView; index: number; claims: Claims; sender?: { name: string; face: string } }

export function Note({ goal, index, claims, sender }: Props) {
  const { id, title, text, state, reward, titleReward } = goal
  const done = state === 'claimed'
  return (
    <li
      className="log-note"
      data-state={state}
      data-paper={done ? 'note' : PAPERS[index % PAPERS.length]}
      data-button={BUTTONS[(index * 3) % BUTTONS.length]}
      data-testid={`goal-${id}`}
      style={{ '--i': Math.min(index, 8) } as CSSProperties}
    >
      <header className="note-head">
        {sender && <img src={sender.face} alt="" width={40} height={40} className="note-face" draggable={false} />}
        <div>
          {sender && <p className="type-label">From {sender.name}</p>}
          <h3>{title}</h3>
        </div>
      </header>
      {!done && (
        <>
          <p className="note-text">{text}</p>
          <Progress goal={goal} />
        </>
      )}
      <footer className="note-foot">
        {!done && <RewardList balances={reward} />}
        {titleReward && <span className="log-title-reward">Title: {titleReward}</span>}
        {state === 'ready' && <ClaimButton goal={goal} claims={claims} />}
        {done && <Logged fresh={claims.fresh.has(id)} />}
      </footer>
    </li>
  )
}
