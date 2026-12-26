import { Link } from 'react-router-dom'
import type { CreatureView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { useShortcuts } from '../../../input'
import { Familiar } from '../../../life/Familiar'
import { whoIs } from '../../../life/who'
import { uiIcon } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { StirringMark } from '../evolution/StirringMark'
import { stirringOf } from '../evolution/needs'
import { useTeam } from '../team/useTeam'
import './loft.css'

function Kin({ creature, index }: { creature: CreatureView; index: number }) {
  const { species, level } = creature
  const stirring = stirringOf(creature)
  return (
    <Link className="roost-loft-kin" to={`/collection/${creature.id}`} aria-label={`${species.name}, level ${level}, place ${index + 1} in your team${stirring === 'ready' ? ', ready to evolve' : ''}`} onClick={() => audio.play('click')} data-testid="team-member">
      <Familiar form={species.sprite} {...whoIs(creature)} className="creature-sprite roost-loft-body" scene={{ place: 'friend' }} />
      <span className="roost-loft-name">
        <i className="roost-loft-number" aria-hidden>{index + 1}</i>
        <strong>{species.name}</strong>
        <small>Lv {level}</small>
        {stirring && <StirringMark state={stirring} />}
      </span>
    </Link>
  )
}

// The team stands on the boards in front of the round window
export function Loft({ team, onChange }: { team: readonly string[]; onChange: () => void }) {
  const members = useTeam(team)
  useShortcuts({ t: { label: 'Change your team', run: onChange } }, { title: 'Collection' })
  return (
    <section className="roost-loft" aria-label="Your team">
      <ul className="roost-loft-team">
        {Array.from({ length: TEAM_SIZE }, (_, index) => {
          const member = members[index]
          return (
            <li key={member?.id ?? `free-${index}`}>
              {!member && <span className="roost-loft-free">Free</span>}
              {member && (member.data ? <Kin creature={member.data} index={index} /> : <span className="roost-loft-kin" aria-hidden />)}
            </li>
          )
        })}
      </ul>
      <Button tone="orange" className="roost-loft-change" icon={uiIcon('paw')} hint="t" aria-haspopup="dialog" onClick={onChange} data-testid="change-team">Change team</Button>
    </section>
  )
}
