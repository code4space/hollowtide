import type { CSSProperties } from 'react'
import { conditionIcon, elementIcon } from '../../../lib/art'
import type { Places } from './layout'
import type { LivePopup } from './usePopups'

// Fans out so stacked numbers stay readable
const LANES = [[0, 0], [-0.3, -0.2], [0.3, -0.24], [-0.04, -0.42], [-0.34, -0.5], [0.34, -0.54]] as const

const sizeOf = (weight = 0) => (weight >= 0.4 ? 'huge' : weight >= 0.2 ? 'large' : weight >= 0.08 ? 'middle' : 'small')

export function Popups({ popups, places }: { popups: LivePopup[]; places: Places }) {
  return (
    <div className="popups" aria-hidden>
      {popups.map(({ key, unit, text, tone, label, icon, match, lane, weight, shift }) => {
        const place = places[unit]
        if (!place) return null
        const [dx, dy] = LANES[lane % LANES.length]!
        const { body } = place
        const style = { left: Math.round(body.x + shift.dx + body.w * (0.5 + dx)), top: Math.round(body.y + shift.dy + body.h * (0.42 + dy)) } as CSSProperties
        return (
          <p key={key} className="popup" data-tone={tone} data-size={weight === undefined ? undefined : sizeOf(weight)} style={style}>
            {label && <small>{label}</small>}
            <span>
              {icon && <img src={conditionIcon(icon)} alt="" width={16} height={16} />}
              {text}
            </span>
            {match && (
              <em data-effect={match.effect}>
                {match.element && <img src={elementIcon(match.element)} alt="" width={24} height={24} />}
                {match.effect === 'weak' ? 'Weak' : 'Resists'}
              </em>
            )}
          </p>
        )
      })}
    </div>
  )
}
