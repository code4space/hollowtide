import { skipToken } from '@reduxjs/toolkit/query'
import type { CreatureView, Element, TeamBond, TeamView } from '@hollowtide/contracts'
import { useGetTeamQuery } from '../../../api/endpoints'
import { conditionIcon, elementIcon, reactionIcon, weatherIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { TeamBonuses } from '../hud/TeamBonuses'
import { Weaknesses } from './Weaknesses'

const VERBS: Record<NonNullable<TeamBond['status']>, string> = {
  burn: 'burns foes', poison: 'poisons foes', chill: 'chills foes', shock: 'shocks foes', sleep: 'puts foes to sleep', marked: 'marks foes',
}
const listed = (names: string[]) => names.join(', ').replace(/, ([^,]*)$/, ' and $1')
const plural = (names: string[], one: string, more: string) => (names.length === 1 ? one : more)

function wordsOf({ kind, status, from, to }: TeamBond) {
  if (!status) return to.length ? `${listed(from)} ${plural(from, 'brings', 'bring')} it. Stronger in it: ${listed(to)}.` : `${listed(from)} ${plural(from, 'brings', 'bring')} it.`
  const verb = VERBS[status]
  const does = kind === 'reaction' ? 'sets it off' : 'gains from it'
  if (from.length === 1 && to.length === 1 && from[0] === to[0]) return `${from[0]} ${verb} and ${does} alone.`
  return `${from.length > 1 ? from.join(' or ') : from[0]} ${verb}, ${to.length > 1 ? to.join(' or ') : to[0]} ${does}.`
}

function pictureOf({ kind, icon }: TeamBond) {
  if (kind === 'weather') return weatherIcon(icon as Parameters<typeof weatherIcon>[0])
  return kind === 'reaction' ? reactionIcon(icon as Parameters<typeof reactionIcon>[0]) : conditionIcon(icon as Parameters<typeof conditionIcon>[0])
}

function Teamwork({ view: { bonuses, bonds, gap }, onSeek }: { view: TeamView; onSeek: (element: Element) => void }) {
  if (!bonuses.length && !bonds.length && !gap) return <p className="muted">Nothing special between these. Each fights alone.</p>
  return (
    <>
      {bonuses.length > 0 && <p className="together-bonuses" data-testid="team-bonuses"><TeamBonuses labels={bonuses} /></p>}
      {bonds.length > 0 && (
        <ul className="bonds" data-testid="bonds">
          {bonds.map((bond) => (
            <li key={bond.id} data-kind={bond.kind}>
              <Icon src={pictureOf(bond)} size={32} />
              <span>
                <strong>{bond.name}</strong>
                {wordsOf(bond)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {gap && (
        <button type="button" className="slot bond-gap" onClick={() => onSeek(gap.element)} data-testid="bond-gap">
          <Icon src={elementIcon(gap.element)} />
          <span>
            {gap.from} {VERBS[gap.status]}. Someone with <b>{gap.element}</b> would set off {gap.reaction}.
          </span>
        </button>
      )}
    </>
  )
}

interface Props {
  ids: string[]
  // Members that have loaded
  team: CreatureView[]
  onSeek: (element: Element) => void
}

export function Together({ ids, team, onSeek }: Props) {
  const alone = ids.length < 2
  const { data, isError } = useGetTeamQuery(alone ? skipToken : ids)
  return (
    <section className="pixel panel together" aria-label="What they do together">
      <h2>Together</h2>
      {alone && <p className="muted">Two or more can help each other.</p>}
      {!alone && isError && <p className="muted">Could not check how they fit together. You can still battle.</p>}
      {!alone && !isError && data && <Teamwork view={data} onSeek={onSeek} />}
      <Weaknesses team={team} />
    </section>
  )
}
