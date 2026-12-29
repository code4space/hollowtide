import { Link } from 'react-router-dom'
import { emblemOf } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { useNow } from '../../journal/time'
import { backIn } from './away'
import './awayNote.css'

const MINUTE = 60_000

// It works at the mill, and what has to wait for it
export function AwayNote({ until }: { until: string }) {
  const now = useNow(MINUTE)
  const time = backIn(until, now)
  return (
    <p className="roost-away" data-testid="away">
      <Icon src={emblemOf('mill')} size={48} />
      <span><b>{time === 'any moment' ? 'Back from the mill any moment' : `At the mill for ${time}`}</b><small>Fights and trials wait until it is back.</small></span>
      <Link className="btn btn-small btn-orange" to="/mill" data-testid="to-mill">To the mill</Link>
    </p>
  )
}
