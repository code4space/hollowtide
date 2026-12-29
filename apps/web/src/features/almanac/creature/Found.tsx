import { Link } from 'react-router-dom'
import type { AlmanacPage } from '@hollowtide/contracts'
import { placeIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { useFeature } from '../../bond'

// Hollows where it can be met
export function Found({ places, text }: NonNullable<AlmanacPage['found']>) {
  const open = useFeature('encounter')
  return (
    <section className="passage" data-testid="almanac-found">
      <h3>Where to find it</h3>
      <p>{text}</p>
      {places.length > 0 && (
        <ul className="creature-places">
          {places.map(({ id, name }) => <li key={id}><Icon src={placeIcon(id)} />{name}</li>)}
        </ul>
      )}
      {places.length > 0 && open && <Link to="/encounter">To the hollows</Link>}
    </section>
  )
}
