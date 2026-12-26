import { Link } from 'react-router-dom'
import { useGetDeepQuery } from '../../api/endpoints'
import { portraitOf, uiIcon } from '../../lib/art'
import { hovered, pressed } from '../../ui/feel'
import { Icon } from '../../ui/Icon'
import { useFeature } from '../bond'
import { moodOf, placeOf, type Mood } from './sleepers'
import './below.css'

const SAID: Record<Mood, string> = {
  locked: '', awake: 'Under this island, and wide awake', restless: 'Under this island. It cannot sleep', asleep: 'Sound asleep under this island',
}

// The way down from a finished island
export function Below({ islandId, className = '' }: { islandId: string; className?: string }) {
  const { data } = useGetDeepQuery(undefined, { skip: !useFeature('deep') })
  const sleeper = data?.sleepers.find((one) => one.islandId === islandId && one.open)
  if (!data || !sleeper) return null
  const mood = moodOf(sleeper, data.restless)
  return (
    <Link className={`pixel night below ${className}`} data-mood={mood} to={placeOf(sleeper.id)} onPointerEnter={hovered} onClick={pressed} data-testid="below">
      <img src={portraitOf(sleeper.sprite)} alt="" width={48} height={48} />
      <span><strong>{sleeper.name}</strong><span className="sr-only">. </span>{SAID[mood]}</span>
      <Icon src={uiIcon('chevronDown')} />
    </Link>
  )
}
