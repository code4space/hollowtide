import type { DeepView, SleeperView } from '@hollowtide/contracts'
import { useGetActiveBattleQuery } from '../../../api/endpoints'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { TypeList } from '../../../ui/TypeBadge'
import { ResumeBattle } from '../../battle/ResumeBattle'
import { moodOf, restlessHere } from '../sleepers'
import { Backdrop } from './Backdrop'
import { Depths } from './Depths'
import { Course, Dream, Feats, Notes, Tale } from './Papers'
import './place.css'

// Face to face with one of them
export function RestingPlace({ deep, sleeper }: { deep: DeepView; sleeper: SleeperView }) {
  const { name, epithet, place, elements, weakTo, open, opensWith } = sleeper
  const battle = useGetActiveBattleQuery().data?.battle
  const mood = moodOf(sleeper, deep.restless)
  return (
    <div className="resting" data-mood={mood}>
      <Backdrop id={sleeper.id} mood={mood} />
      <div className="resting-papers">
        <header className="resting-name">
          <p>{place}</p>
          <p className="resting-title" aria-hidden>{name}</p>
          <p className="resting-epithet">{epithet}</p>
          <div className="resting-kinds"><TypeList elements={elements} /><TypeList elements={weakTo} label="Weak to" /></div>
        </header>
        {battle && <ResumeBattle mode={battle.mode} />}
        {open ? <Depths sleeper={sleeper} restless={restlessHere(deep, sleeper.id)} /> : <p className="pixel panel depth-lock"><Icon src={uiIcon('lock')} />{opensWith}</p>}
        <Tale sleeper={sleeper} />
        {open && (
          <>
            <Notes sleeper={sleeper} />
            <Course sleeper={sleeper} />
            <Feats sleeper={sleeper} />
            <Dream sleeper={sleeper} />
          </>
        )}
      </div>
    </div>
  )
}
