import type { CreatureView, LookView, ShiftView, SwapView } from '@hollowtide/contracts'
import { iconOf, statIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { KeyHint } from '../../../ui/KeyCap'
import { Explained } from '../dossier/Explained'
import type { Member } from '../team/useTeam'
import { useCrew } from './crewContext'
import { shiftIcon, signed } from '../dossier/shiftArt'
import './changes.css'

const Shift = ({ shift, good }: { shift: ShiftView; good: boolean }) => (
  <li data-good={good}>
    <span className="roost-shift-sign" aria-hidden>{good ? '+' : '\u2212'}</span>
    <Icon src={shiftIcon(shift)} />
    <span><span className="sr-only">{good ? 'Gains' : 'Loses'} </span><b>{shift.name}</b>{shift.text && <small><Explained text={shift.text} /></small>}</span>
  </li>
)

const Weight = ({ name, icon, value }: { name: string; icon: string; value: number }) => (
  value === 0 ? null : <span className="roost-weight" data-way={value > 0 ? 'up' : 'down'}><Icon src={icon} size={16} />{signed(value)} {name}</span>
)

// Worries are bad news, and good news once they are solved
function Shifts({ swap: { gains, losses, power, speed } }: { swap: SwapView }) {
  const quiet = gains.length + losses.length === 0
  return (
    <>
      {quiet ? <p>Otherwise the team stays as it is.</p> : (
        <ul className="roost-shifts">
          {gains.map((shift) => <Shift key={shift.id} shift={shift} good />)}
          {losses.map((shift) => <Shift key={shift.id} shift={shift} good={false} />)}
        </ul>
      )}
      <p className="roost-weights"><Weight name="power" icon={statIcon('power')} value={power} /><Weight name="average speed" icon={statIcon('spd')} value={speed} /></p>
    </>
  )
}

const Face = ({ member }: { member?: Member }) => <span className="roost-choice-face">{member?.data && <img src={iconOf(member.data.species.sprite)} alt="" draggable={false} />}</span>
const VERDICTS: Record<SwapView['verdict'], string> = { better: 'Better', even: 'About even', worse: 'Worse' }
const wordFor = (swap: SwapView, best?: SwapView) => (swap !== best ? VERDICTS[swap.verdict] : swap.verdict === 'worse' ? 'Least loss' : 'Best')

function Choices({ creature, look }: { creature: CreatureView; look: LookView }) {
  const { lineup: { incoming, send }, members, unavailable } = useCrew()
  const barred = unavailable.has(creature.id)
  const best = look.best === null ? undefined : look.swaps[look.best]
  return (
    <>
      {best?.verdict === 'worse' && <p className="roost-advice">The team looks stronger as it is.</p>}
      <ul className="roost-choices" aria-label="Who makes room">
        {look.swaps.map((swap) => (
          <li key={swap.place}>
            <button
              type="button"
              className="roost-choice"
              data-best={swap === best}
              data-verdict={swap.verdict}
              disabled={barred}
              onClick={() => send({ type: 'drop', index: swap.place, id: creature.id })}
              data-testid={`swap-${swap.place}`}
            >
              <Face member={members[swap.place]} />
              <span>
                <b>For {swap.leaves?.name}</b>
                <small>{swap.why}</small>
              </span>
              <span className="roost-verdict">{swap === best && <Icon src={uiIcon('check')} size={16} />}{wordFor(swap, best)}</span>
              {incoming === creature.id && <KeyHint name={String(swap.place + 1)} />}
            </button>
          </li>
        ))}
      </ul>
      {best && <details className="roost-details"><summary>All of it, for {best.leaves?.name}</summary><Shifts swap={best} /></details>}
    </>
  )
}

// What the team gains and loses with this one
export function Changes({ creature }: { creature: CreatureView }) {
  const { lineup: { team }, scouting: { lookFor, stale, failed } } = useCrew()
  const look = lookFor(creature.id)
  const [first, ...others] = look?.swaps ?? []
  const inTeam = team.includes(creature.id)
  const title = inTeam ? 'If it leaves' : team.length === 0 ? 'As the first' : others.length ? 'Who makes room?' : first?.leaves ? `In place of ${first.leaves.name}` : 'If it joins'
  return (
    <section className="roost-changes" aria-busy={stale} data-testid="changes">
      <h3>{title}</h3>
      {!look && <p>{failed ? 'Could not work out what it would change. You can still pick.' : 'Thinking it over...'}</p>}
      {first && !others.length && <Shifts swap={first} />}
      {look && others.length > 0 && <Choices creature={creature} look={look} />}
    </section>
  )
}
