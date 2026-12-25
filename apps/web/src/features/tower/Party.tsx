import type { BoonView, ExpeditionMemberView } from '@hollowtide/contracts'
import { useGetCreatureQuery } from '../../api/endpoints'
import { spireArt } from '../../lib/art'
import { Familiar } from '../../life/Familiar'
import { whoIs } from '../../life/who'
import { tintOf } from './look'

const MOST_LIGHTS = 9

// Boons light the way, one lantern each
const Lights = ({ boons }: { boons: BoonView[] }) => (
  <span className="party-lights">
    {boons.slice(0, MOST_LIGHTS).map(({ id }) => <img key={id} src={spireArt(`light-${tintOf(id)}`)} alt="" />)}
  </span>
)

const TIRED = 30

function Climber({ creatureId, sprite, health }: ExpeditionMemberView) {
  const { data } = useGetCreatureQuery(creatureId)
  return (
    <span data-fainted={health === 0}>
      <Familiar form={sprite} seed={creatureId} {...(data && whoIs(data))} className="creature-sprite" hold={health === 0 ? 'fallen' : health < TIRED ? 'pant' : null} scene={{ place: 'standing' }} />
    </span>
  )
}

export const Climbers = ({ team, boons }: { team: ExpeditionMemberView[]; boons: BoonView[] }) => (
  <>
    {boons.length > 0 && <Lights boons={boons} />}
    <span className="climbers">
      {team.map((member) => <Climber key={member.creatureId} {...member} />)}
    </span>
  </>
)

function Volunteer({ id }: { id: string }) {
  const { data } = useGetCreatureQuery(id)
  return <span>{data && <Familiar form={data.species.sprite} {...whoIs(data)} className="creature-sprite" scene={{ place: 'player' }} />}</span>
}

// Ready to go, or Moth when nobody came
export function Volunteers({ team }: { team: string[] }) {
  if (team.length) return <span className="climbers">{team.map((id) => <Volunteer key={id} id={id} />)}</span>
  return (
    <span className="start-sign">
      <img src={spireArt('moth')} alt="" />
      <strong>Start here</strong>
    </span>
  )
}
