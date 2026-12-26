import type { Element, TeamBond, TeamReport } from '@hollowtide/contracts'
import { elementIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { TeamBonuses } from '../../battle/hud/TeamBonuses'
import { listed, shiftIcon } from '../dossier/shiftArt'
import './together.css'

const VERBS: Record<NonNullable<TeamBond['status']>, string> = {
  burn: 'burns foes', poison: 'poisons foes', chill: 'chills foes', shock: 'shocks foes', sleep: 'puts foes to sleep', marked: 'marks foes',
}
const plural = (names: string[], one: string, more: string) => (names.length === 1 ? one : more)

function wordsOf({ kind, status, from, to }: TeamBond) {
  if (!status) return to.length ? `${listed(from)} ${plural(from, 'brings', 'bring')} it. Stronger in it: ${listed(to)}.` : `${listed(from)} ${plural(from, 'brings', 'bring')} it.`
  const verb = VERBS[status]
  const does = kind === 'reaction' ? 'sets it off' : 'gains from it'
  if (from.length === 1 && to.length === 1 && from[0] === to[0]) return `${from[0]} ${verb} and ${does} alone.`
  return `${from.length > 1 ? from.join(' or ') : from[0]} ${verb}, ${to.length > 1 ? to.join(' or ') : to[0]} ${does}.`
}

function Teamwork({ report: { bonuses, bonds, gap }, onSeek }: { report: TeamReport; onSeek: (element: Element) => void }) {
  if (!bonuses.length && !bonds.length && !gap) return <p>Nothing special between these. Each fights alone.</p>
  return (
    <>
      {bonuses.length > 0 && <p className="together-bonuses" data-testid="team-bonuses"><TeamBonuses labels={bonuses} /></p>}
      {bonds.length > 0 && (
        <ul className="bonds" data-testid="bonds">
          {bonds.map((bond) => (
            <li key={bond.id} data-kind={bond.kind}>
              <Icon src={shiftIcon(bond)} size={32} />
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

const Fears = ({ fears }: Pick<TeamReport, 'fears'>) => (
  <div className="weaknesses">
    <h3>Watch out for</h3>
    <ul>
      {fears.map(({ element, names }) => (
        <li key={element} data-shared={names.length > 1} title={`${element} hurts ${listed(names)}`}>
          <Icon src={elementIcon(element)} />
          <span className={names.length > 1 ? 'weak-name' : 'sr-only'}>{element}</span>
          {names.length > 1 && <span aria-hidden>×{names.length}</span>}
          <span className="sr-only">hurts {listed(names)}</span>
        </li>
      ))}
    </ul>
  </div>
)

interface Props {
  size: number
  report?: TeamReport
  failed: boolean
  onSeek: (element: Element) => void
}

export function Together({ size, report, failed, onSeek }: Props) {
  return (
    <section className="pixel panel together" aria-label="What they do together">
      <h2>Together</h2>
      {size < 2 && <p>Two or more can help each other.</p>}
      {size > 1 && failed && <p>Could not check how they fit together. You can still go.</p>}
      {size > 1 && !failed && report && <Teamwork report={report} onSeek={onSeek} />}
      {report && report.fears.length > 0 && <Fears fears={report.fears} />}
    </section>
  )
}
