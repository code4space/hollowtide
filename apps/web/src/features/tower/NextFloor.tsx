import type { TowerFloorView } from '@hollowtide/contracts'
import { useShortcuts } from '../../input'
import { spireArt } from '../../lib/art'
import { Button } from '../../ui/Button'
import { RewardList } from '../../ui/RewardList'
import { TypeList } from '../../ui/TypeBadge'
import { HabitList } from '../battle/habits/HabitList'
import { BattleFirst } from '../battle/ResumeBattle'
import { KIND_NAMES } from './floors'
import { counted } from '../../lib/counted'
import './permit.css'

interface Props {
  next: TowerFloorView
  picksLeft: number
  busy: boolean
  fighting: boolean
  onClimb: () => void
}

const Rule = ({ kind, name, text }: { kind: 'theme' | 'boss'; name: string; text: string }) => (
  <p className="permit-rule" data-kind={kind}><strong>{name}</strong> {text}</p>
)

export function NextFloor({ next, picksLeft, busy, fighting, onClimb }: Props) {
  const { floor, kind, theme, level, foes, bossRule, firstReward } = next
  const waiting = picksLeft > 0
  const blocked = fighting && !busy
  useShortcuts({ g: { label: `Climb to floor ${floor}`, run: onClimb } }, { active: !blocked && !busy && !waiting })
  return (
    <section className="permit" data-kind={kind} aria-label="Next floor" data-testid="next-floor">
      <header className="permit-head">
        <h2>{KIND_NAMES[kind]} {floor}</h2>
        <p>Level {level}</p>
      </header>
      <div className="permit-foes">
        <span className="permit-shades" aria-hidden>
          {Array.from({ length: foes.count }, (_, i) => <img key={i} src={spireArt(`shade-${kind === 'boss' ? 'boss' : i % 3}`)} alt="" />)}
        </span>
        <div>
          <span>{counted(foes.count, 'enemy', 'enemies')}:</span>
          <TypeList elements={foes.elements} />
        </div>
      </div>
      <HabitList quirks={foes.quirks} />
      {theme && <Rule kind="theme" {...theme} />}
      {bossRule && <Rule kind="boss" {...bossRule} />}
      {firstReward && (
        <div className="permit-first">
          <h3>First clear</h3>
          <RewardList balances={firstReward} />
        </div>
      )}
      {blocked ? <BattleFirst className="btn-big" /> : (
        <Button weight={waiting ? 'normal' : 'primary'} size="big" hint="g" disabled={busy || waiting} onClick={onClimb} data-focus-first={!waiting || undefined} data-testid="climb">
          {waiting ? (picksLeft > 1 ? `Pick ${picksLeft} boons first` : 'Pick a boon first') : busy ? 'Climbing...' : 'Climb'}
        </Button>
      )}
    </section>
  )
}
