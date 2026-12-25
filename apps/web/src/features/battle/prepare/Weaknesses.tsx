import type { CreatureView } from '@hollowtide/contracts'
import { elementIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { weaknessesOf } from '../../roster/team/insight'

export function Weaknesses({ team }: { team: CreatureView[] }) {
  const weak = weaknessesOf(team)
  if (!weak.length) return null
  return (
    <div className="weaknesses">
      <h3>Watch out for</h3>
      <ul>
        {weak.map(([element, names]) => (
          <li key={element} data-shared={names.length > 1} title={`${element} hurts ${names.join(', ')}`}>
            <Icon src={elementIcon(element)} />
            <span className={names.length > 1 ? 'weak-name' : 'sr-only'}>{element}</span>
            {names.length > 1 && <span aria-hidden>×{names.length}</span>}
            <span className="sr-only">hurts {names.join(', ')}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
