import { Link } from 'react-router-dom'
import type { CreatureView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { Familiar } from '../../../life/Familiar'
import { whoIs } from '../../../life/who'
import { uiIcon } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { StirringMark } from '../evolution/StirringMark'
import { stirringOf } from '../evolution/needs'
import type { TeamDraft } from './useTeamDraft'
import './loft.css'

function Kin({ creature, index, draft }: { creature: CreatureView; index: number; draft: TeamDraft }) {
  const { species, level } = creature
  const { open, incoming, send } = draft.lineup
  const stirring = stirringOf(creature)
  const body = (
    <>
      <Familiar form={species.sprite} {...whoIs(creature)} className="creature-sprite roost-loft-body" scene={{ place: 'friend' }} />
      <span className="roost-loft-name">
        <i className="roost-loft-number" aria-hidden>{index + 1}</i>
        <strong>{species.name}</strong>
        <small>Lv {level}</small>
        {stirring && <StirringMark state={stirring} />}
      </span>
    </>
  )
  if (draft.editing) {
    return (
      <button type="button" className="roost-loft-kin" data-asked={incoming !== null} aria-pressed={open === index} aria-label={`${species.name}, place ${index + 1}. Swap`} onClick={() => send({ type: 'berth', index })} data-testid="team-member">
        {body}
      </button>
    )
  }
  return (
    <Link className="roost-loft-kin" to={`/collection/${creature.id}`} aria-label={`${species.name}, level ${level}, place ${index + 1} in your team${stirring === 'ready' ? ', ready to evolve' : ''}`} onClick={() => audio.play('click')} data-testid="team-member">
      {body}
    </Link>
  )
}

// The team stands on the boards in front of the round window
export function Loft({ draft }: { draft: TeamDraft }) {
  const { editing, members, suggestion, lineup: { stage } } = draft
  return (
    <section ref={stage} className="roost-loft" aria-label="Your team">
      <ul className="roost-loft-team">
        {Array.from({ length: TEAM_SIZE }, (_, index) => {
          const member = members[index]
          return (
            <li key={member?.id ?? `free-${index}`}>
              {!member && <span className="roost-loft-free">{editing ? 'Pick below' : 'Free'}</span>}
              {member && (member.data ? <Kin creature={member.data} index={index} draft={draft} /> : <span className="roost-loft-kin" aria-hidden />)}
            </li>
          )
        })}
      </ul>
      {editing
        ? <Button key="suggest" tone="orange" className="roost-loft-change" disabled={suggestion.busy} onClick={() => void suggestion.suggest()} data-testid="suggest-team">{suggestion.busy ? 'Looking...' : 'Suggest a team'}</Button>
        : <Button key="change" tone="orange" className="roost-loft-change" icon={uiIcon('paw')} onClick={draft.edit} data-testid="change-team">Change team</Button>}
    </section>
  )
}
