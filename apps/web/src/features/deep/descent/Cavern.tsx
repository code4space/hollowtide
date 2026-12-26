import type { RefObject } from 'react'
import { Link } from 'react-router-dom'
import type { SleeperView } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { pressed } from '../../../ui/feel'
import { Icon } from '../../../ui/Icon'
import { TypeList } from '../../../ui/TypeBadge'
import { daring, isWon, known, placeOf, type Mood } from '../sleepers'
import { DepthMarks } from './DepthMarks'
import { Hollow } from './Hollow'

const MOODS: Record<Mood, string> = { locked: 'Out of reach', awake: 'It has noticed you', restless: 'Restless this week', asleep: 'Fast asleep' }

function callFor(sleeper: SleeperView, mood: Mood) {
  if (mood === 'restless') return 'See what is wrong'
  if (mood === 'awake') return sleeper.tries ? 'Go back down' : 'Go down to it'
  return isWon(sleeper) ? 'Look in on it' : 'Wake it for more'
}

export function Cavern({ sleeper, mood, visitor }: { sleeper: SleeperView; mood: Mood; visitor: RefObject<HTMLElement | null> }) {
  const { id, name, epithet, place, elements, open, opensWith, depths, notes, feats } = sleeper
  return (
    <li id={id} className="cavern" data-mood={mood} data-testid={`cavern-${id}`}>
      <Hollow id={id} mood={mood} visitor={visitor} />
      <article className="timber recess cavern-sign" aria-labelledby={`${id}-name`}>
        <p className="cavern-mood">{MOODS[mood]}</p>
        <h2 id={`${id}-name`}>{name}</h2>
        <p className="cavern-epithet">{epithet}</p>
        <p className="cavern-place">{place}</p>
        {open ? (
          <>
            <TypeList elements={elements} />
            <DepthMarks depths={depths} />
            <p className="cavern-count">{known(sleeper)} of {notes.length} notes, {daring(sleeper)} of {feats.length} feats</p>
            <Link className={`btn ${mood === 'asleep' ? 'btn-orange' : 'btn-yellow'}`} to={placeOf(id)} onClick={pressed} data-testid={`visit-${id}`}>{callFor(sleeper, mood)}</Link>
          </>
        ) : (
          <p className="cavern-lock"><Icon src={uiIcon('lock')} /><span>{opensWith}. <Link to="/adventure">To the map</Link></span></p>
        )}
      </article>
    </li>
  )
}
