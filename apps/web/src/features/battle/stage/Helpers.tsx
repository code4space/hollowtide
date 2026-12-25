import type { CSSProperties } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { summonIcon } from '../../../lib/art'
import type { Frame } from '../frame'
import type { Placement, Places } from './layout'
import './helpers.css'

const ICON = 24
// Shoulder height, one behind the other
const HEIGHT = 0.16
const STEP = 0.24

const middleOf = ({ body }: Placement) => ({ x: body.x + body.w / 2, y: body.y + body.h * 0.5 })

interface Props { battle: BattleView; frame?: Frame; places: Places; width: number }

// Whoever was called stands beside its caller, and leaps at whoever it strikes
export function Helpers({ battle, frame, places, width }: Props) {
  const moving = frame?.helper
  const parting = moving?.how === 'leaves' ? [moving.summon] : []
  const all = [...battle.summons.filter(({ id }) => id !== parting[0]?.id), ...parting]
  return (
    <div className="stage-helpers" aria-hidden>
      {all.map(({ id, kind, side, owner }) => {
        const place = places[owner]
        if (!place) return null
        const own = moving?.summon.id === id ? moving : undefined
        const nth = all.filter((one) => one.owner === owner).findIndex((one) => one.id === id)
        const size = ICON * Math.max(1, Math.round(place.scale * 0.75))
        const { body } = place
        const x = Math.max(size / 2, Math.min(width - size / 2, body.x + body.w / 2 + (side === 0 ? 1 : -1) * (body.w / 2 + size * 0.1)))
        const y = body.y + body.h * (HEIGHT + nth * STEP)
        const goal = own?.how === 'acts' && own.to && places[own.to] ? middleOf(places[own.to]!) : undefined
        const style = { left: Math.round(x), top: Math.round(y), '--size': `${size}px`, '--dx': `${Math.round((goal?.x ?? x) - x)}px`, '--dy': `${Math.round((goal?.y ?? y) - y)}px` } as CSSProperties
        return (
          <span key={id} className="stage-helper" data-how={own?.how} data-leaps={Boolean(goal) || undefined} style={style} data-testid={`helper-${kind}`}>
            <img src={summonIcon(kind)} alt="" draggable={false} />
          </span>
        )
      })}
    </div>
  )
}
