import { Link } from 'react-router-dom'
import { useGetCreatureQuery } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { uiIcon } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Familiar } from '../../../life/Familiar'
import { whoIs } from '../../../life/who'
import { StirringMark } from '../evolution/StirringMark'
import { stirringOf } from '../evolution/needs'
import type { TeamDraft } from './useTeamDraft'
import './loft.css'

function Member({ id, draft }: { id: string; draft: TeamDraft }) {
  const { data: creature } = useGetCreatureQuery(id)
  if (!creature) return <span className="roost-loft-kin" aria-hidden />
  const { species, level } = creature
  const stirring = stirringOf(creature)
  const body = (
    <>
      <Familiar form={species.sprite} {...whoIs(creature)} className="creature-sprite roost-loft-body" scene={{ place: 'friend' }} />
      <span className="roost-loft-name">
        <strong>{species.name}</strong>
        <small>Lv {level}</small>
        {stirring && <StirringMark state={stirring} />}
      </span>
    </>
  )
  if (draft.editing) {
    return <button type="button" className="roost-loft-kin" aria-label={`Send ${species.name} back to the shelves`} onClick={() => draft.toggle(id)} data-testid="team-member">{body}</button>
  }
  return (
    <Link className="roost-loft-kin" to={`/collection/${id}`} aria-label={`${species.name}, level ${level}, in your team${stirring === 'ready' ? ', ready to evolve' : ''}`} onClick={() => audio.play('click')} data-testid="team-member">
      {body}
    </Link>
  )
}

// The team stands on the boards in front of the round window
export function Loft({ draft }: { draft: TeamDraft }) {
  const { team, editing } = draft
  return (
    <section className="roost-loft" aria-label="Your team">
      <ul className="roost-loft-team">
        {Array.from({ length: TEAM_SIZE }, (_, index) => {
          const id = team[index]
          return <li key={id ?? `free-${index}`}>{id ? <Member id={id} draft={draft} /> : <span className="roost-loft-free">{editing ? 'Pick below' : 'Free'}</span>}</li>
        })}
      </ul>
      {!editing && (
        <Button tone="orange" className="roost-loft-change" icon={uiIcon('paw')} onClick={draft.edit} data-testid="change-team">Change team</Button>
      )}
    </section>
  )
}
