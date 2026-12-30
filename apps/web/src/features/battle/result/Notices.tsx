import { Link } from 'react-router-dom'
import type { BattleRewards, UnitView } from '@hollowtide/contracts'
import { useGetPlayerQuery, useGetPracticeQuery } from '../../../api/endpoints'
import { elementIcon, uiIcon } from '../../../lib/art'
import { Familiar } from '../../../life/Familiar'
import { whoFights } from '../../../life/who'
import { Icon } from '../../../ui/Icon'
import { doorOf, isOpen } from '../../guide/doors'
import { PAGE_OF } from '../../practice/lessons'
import type { Lesson } from './lesson'

export function Stirring({ creatures }: { creatures: BattleRewards['stirring'] }) {
  return creatures.map(({ id, name }) => (
    <Link key={id} className="pixel night panel stir" to={`/collection/${id}`} data-testid="stirring">
      <Icon src={uiIcon('paw')} size={48} />
      <span>
        <strong>{name} is stirring.</strong> Something could change.
      </span>
      <Icon src={uiIcon('arrow')} />
    </Link>
  ))
}

export function LessonNote({ lesson: { text, elements, practice } }: { lesson: Lesson }) {
  const open = useGetPlayerQuery().data?.journey.open ?? []
  const room = useGetPracticeQuery(undefined, { skip: !isOpen(doorOf('/practice'), open) }).data?.lessons.find(({ id, open }) => id === practice && open)
  return (
    <section className="pixel panel lesson" aria-label="For next time">
      <h2>For next time</h2>
      <p>
        {elements.map((element) => (
          <Icon key={element} src={elementIcon(element)} />
        ))}
        {text}
      </p>
      {room && <Link className="lesson-room" to={PAGE_OF[practice] ?? '/practice'} data-testid="result-practice">Practise it at Slack Water: {room.title}</Link>}
    </section>
  )
}

// Only where Slack Water is open
export function PractiseWay() {
  const open = useGetPlayerQuery().data?.journey.open ?? []
  return isOpen(doorOf('/practice'), open) ? <Link className="btn btn-dark btn-big" to="/practice" data-testid="result-practice">Practise</Link> : null
}

// It leaves alone, out of the light
export function Farewell({ exiled, unit }: { exiled: { name: string }; unit?: UnitView }) {
  return (
    <section className="farewell" role="alert" data-testid="exile-notice">
      {unit && (
        <span className="farewell-body">
          <Familiar form={unit.sprite} {...whoFights(unit)} className="creature-sprite" view="back" hold="trudge" />
        </span>
      )}
      <p>
        <strong>{exiled.name} is gone.</strong>
        <span>{exiled.name} has been exiled from your collection for good.</span>
      </p>
    </section>
  )
}

