import { Link } from 'react-router-dom'
import { useGetCompanionQuery, useGetPlayerQuery } from '../../api/endpoints'
import { careIcon, uiIcon } from '../../lib/art'
import { CARE_NAMES } from '../../lib/game'
import { Button } from '../../ui/Button'
import { CreatureImage } from '../../ui/CreatureImage'
import { Icon } from '../../ui/Icon'
import { Skeleton } from '../../ui/states'
import { Countdown } from './Countdown'
import { useFeature } from './useFeature'
import './wishes.css'

function Member({ id }: { id: string }) {
  const { data, isError, refetch } = useGetCompanionQuery(id)
  if (isError && !data) {
    return (
      <div className="bond-member-lost" role="alert">
        <span>It would not say.</span>
        <Button size="small" icon={uiIcon('refresh')} onClick={refetch}>Ask again</Button>
      </div>
    )
  }
  if (!data) return <Skeleton height={56} />
  const { creature: { species }, wishes } = data
  const open = wishes.filter(({ granted }) => !granted)
  return (
    <Link className="bond-member" to={`/collection/${id}?page=bond`} data-testid="team-wish">
      <span className="bond-member-face"><CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} alt="" /></span>
      <span className="bond-member-text">
        <b>{species.name}</b>
        <small>{open.length ? `Would like: ${open.map(({ act }) => CARE_NAMES[act].toLowerCase()).join(', ')}` : 'Has all it wished for'}</small>
      </span>
      <span className="bond-member-wishes" aria-hidden>
        {wishes.map(({ act, granted }) => (
          <span key={act} data-granted={granted}>
            <Icon src={careIcon(act)} />
            {granted && <Icon src={uiIcon('check')} size={16} />}
          </span>
        ))}
      </span>
    </Link>
  )
}

function Members() {
  const team = useGetPlayerQuery().data?.loadout ?? []
  const endsAt = useGetCompanionQuery(team[0] ?? '', { skip: !team.length }).data?.wishesEndAt
  if (!team.length) return <p>Choose a team, and it will tell you what it wants.</p>
  return (
    <>
      <ul className="bond-members">{team.map((id) => <li key={id}><Member id={id} /></li>)}</ul>
      {endsAt && <p className="bond-members-foot"><Countdown endsAt={endsAt} /></p>}
    </>
  )
}

// What the whole team would like today
export function TeamWishes() {
  if (!useFeature('bonds')) return null
  return (
    <section className="bond-team" aria-label="Wishes of your team" data-testid="team-wishes">
      <Members />
    </section>
  )
}
