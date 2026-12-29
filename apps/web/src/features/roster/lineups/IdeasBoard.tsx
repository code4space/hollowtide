import type { LineupsView, LineupView } from '@hollowtide/contracts'
import { useArrival } from '../../../input'
import { strategyIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { Faces } from './Faces'
import { sameCrew } from './sides'

const STEPS = 5
const TOP = 100
const standOf = (score: number) => Math.min(STEPS, Math.max(1, Math.ceil((score / TOP) * STEPS)))

export const Against = ({ against }: { against: NonNullable<LineupView['against']> }) => (
  <span className="ideas-against">
    <span className="ideas-stand" role="img" aria-label={`Against these foes: ${standOf(against.score)} of ${STEPS}`}>
      {Array.from({ length: STEPS }, (_, at) => <i key={at} data-on={at < standOf(against.score)} />)}
    </span>
    <span>{against.text}</span>
  </span>
)

interface CardProps { lineup: LineupView; why?: string; isYours: boolean; first: boolean; onOpen: () => void }

function Card({ lineup: { strategy, name, idea, members, against }, why, isYours, first, onOpen }: CardProps) {
  return (
    <li>
      <button type="button" className="slot ideas-card" data-fits={why !== undefined} onClick={onOpen} data-focus-first={first || undefined} data-testid={`idea-${strategy}`}>
        <span className="ideas-card-head">
          <Icon src={strategyIcon(strategy)} size={48} />
          <span><b>{name}</b><span>{idea}</span></span>
        </span>
        <Faces ids={members.map(({ creatureId }) => creatureId)} />
        {why && <span className="ideas-why"><Icon src={uiIcon('target')} size={16} />{why}</span>}
        {against && <Against against={against} />}
        {isYours && <span className="ideas-yours"><Icon src={uiIcon('check')} size={16} />Your team right now</span>}
      </button>
    </li>
  )
}

interface Props { view: LineupsView; known: boolean; team: string[]; last: LineupView['strategy'] | null; onOpen: (strategy: LineupView['strategy']) => void }

// Several good answers, never one right one
export function IdeasBoard({ view: { lineups, picks }, known, team, last, onOpen }: Props) {
  const board = useArrival<HTMLDivElement>(last ? `[data-testid="idea-${last}"]` : 'button')
  const whyOf = new Map(picks.map(({ strategy, why }) => [strategy, why]))
  const fitting = picks.flatMap(({ strategy }) => lineups.find((lineup) => lineup.strategy === strategy) ?? [])
  const others = lineups.filter(({ strategy }) => !whyOf.has(strategy))
  const card = (lineup: LineupView, first: boolean) => (
    <Card
      key={lineup.strategy}
      lineup={lineup}
      why={whyOf.get(lineup.strategy)}
      isYours={sameCrew(lineup.members.map(({ creatureId }) => creatureId), team)}
      first={first}
      onOpen={() => onOpen(lineup.strategy)}
    />
  )
  if (!lineups.length) return <p>Too few Familiars for a plan. Befriend a few more, then come back.</p>
  return (
    <div ref={board} className="ideas-board" data-testid="ideas-board">
      {fitting.length > 0 && (
        <section>
          <h3 className="section-title">{known ? 'These suit the fight ahead' : 'These suit your crew'}</h3>
          <ul className="ideas-cards">{fitting.map((lineup, index) => card(lineup, index === 0))}</ul>
        </section>
      )}
      {others.length > 0 && (
        <section>
          <h3 className="section-title">{fitting.length ? 'Other ways to win' : 'Ways to win'}</h3>
          <ul className="ideas-cards">{others.map((lineup, index) => card(lineup, !fitting.length && index === 0))}</ul>
        </section>
      )}
    </div>
  )
}
