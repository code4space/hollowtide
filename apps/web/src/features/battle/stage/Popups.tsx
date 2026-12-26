import type { CSSProperties } from 'react'
import { conditionIcon, elementIcon } from '../../../lib/art'
import type { Places } from './layout'
import { sizeOf } from './popupSize'
import type { LivePopup } from './usePopups'

// Fans out so stacked numbers stay readable
const LANES = [[0, 0], [-0.3, -0.2], [0.3, -0.24], [-0.04, -0.42], [-0.34, -0.5], [0.34, -0.54]] as const

// Numbers leave the wound in sight
const ABOVE = 0.22

// Half the width of a number or a word, roughly
const halfOf = ({ text, label = '', weight }: LivePopup) => 12 + Math.max(text.length * (weight === undefined ? 5 : 12), label.length * 5)
const inside = (x: number, half: number, width: number) => Math.round(Math.max(half, Math.min(width - half, x)))

export function Popups({ popups, places, width }: { popups: LivePopup[]; places: Places; width: number }) {
  return (
    <div className="popups" aria-hidden>
      {popups.map((popup) => {
        const { key, unit, text, tone, label, icon, match, chain, aside, lane, weight, shift } = popup
        const place = places[unit]
        if (!place) return null
        const [dx, dy] = LANES[lane % LANES.length]!
        const { body } = place
        const style = { left: inside(body.x + shift.dx + body.w * (0.5 + dx), halfOf(popup), width), top: Math.round(body.y + shift.dy + body.h * ((weight === undefined ? 0.42 : ABOVE) + dy)) } as CSSProperties
        return (
          <p key={key} className="popup" data-tone={tone} data-size={weight === undefined ? undefined : sizeOf(popup)} data-aside={aside || undefined} style={style}>
            {label && <small>{label}</small>}
            <span>
              {icon && <img src={conditionIcon(icon)} alt="" width={16} height={16} />}
              {text}
            </span>
            {(match || chain) && (
              <span className="popup-notes">
                {match && (
                  <em data-effect={match.effect}>
                    {match.element && <img src={elementIcon(match.element)} alt="" width={24} height={24} />}
                    {match.effect === 'weak' ? 'Weak' : 'Resists'}
                  </em>
                )}
                {chain && <em data-effect="chain"><img src={conditionIcon('linked')} alt="" width={16} height={16} />Chain x{chain}</em>}
              </span>
            )}
          </p>
        )
      })}
    </div>
  )
}
