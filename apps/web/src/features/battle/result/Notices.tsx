import { Link } from 'react-router-dom'
import type { BattleRewards, UnitView } from '@hollowtide/contracts'
import { elementIcon, uiIcon } from '../../../lib/art'
import { Familiar } from '../../../life/Familiar'
import { whoFights } from '../../../life/who'
import { Icon } from '../../../ui/Icon'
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

export const LessonNote = ({ lesson }: { lesson: Lesson }) => (
  <section className="pixel panel lesson" aria-label="For next time">
    <h2>For next time</h2>
    <p>
      {lesson.elements.map((element) => (
        <Icon key={element} src={elementIcon(element)} />
      ))}
      {lesson.text}
    </p>
  </section>
)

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

