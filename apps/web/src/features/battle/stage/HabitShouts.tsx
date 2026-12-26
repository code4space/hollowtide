import { quirkIcon } from '../../../lib/art'
import type { Places } from './layout'
import type { Shout } from './useShouts'

const ROOM = 116

// What foes do out of habit, said over their heads
export function HabitShouts({ shouts, places, width }: { shouts: Shout[]; places: Places; width: number }) {
  return shouts.map(({ key, unit, id, name, text, deed, shift }) => {
    const place = places[unit]
    if (!place) return null
    const { x, y, w, h } = place.body
    const style = { left: Math.round(Math.max(ROOM, Math.min(width - ROOM, x + shift.dx + w / 2))), top: Math.round(y + shift.dy + h * 0.16) }
    return (
      <p key={key} className="habit-shout" data-deed={deed} style={style} aria-hidden>
        <img src={quirkIcon(id)} alt="" width={16} height={16} />
        <span><small>{name}</small>{text}</span>
      </p>
    )
  })
}
