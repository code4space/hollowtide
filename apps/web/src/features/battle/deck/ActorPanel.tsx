import type { UnitView } from '@hollowtide/contracts'
import { portraitOf } from '../../../lib/art'
import { percentOf } from '../../../lib/game'
import { Tooltip } from '../../../ui/Tooltip'

// Who is up now
export function ActorPanel({ actor, live }: { actor: UnitView; live: boolean }) {
  const { name, level, hp, maxHp, barrier, elements, trait, sprite } = actor
  const share = percentOf(hp, maxHp)
  return (
    <div className="pilot" data-live={live}>
      <span className="pilot-face" data-element={elements[0]}>
        <img src={portraitOf(sprite)} alt="" width={144} height={144} />
      </span>
      <div className="pilot-text">
        <p className="pilot-name">{name}</p>
        <p className="pilot-level">Lv. {level}</p>
        <div className="pilot-hp" aria-hidden>
          <span data-level={share <= 25 ? 'low' : share <= 50 ? 'mid' : 'high'} style={{ transform: `scaleX(${share / 100})` }} />
        </div>
        <p className="pilot-numbers num">{hp}<small>/{maxHp}</small>{barrier > 0 && <b> +{barrier}</b>}</p>
        {trait && (
          <Tooltip tip={<><b>{trait.name}</b><br />{trait.description}</>}>
            <button type="button" className="pilot-trait" tabIndex={-1}>{trait.name}</button>
          </Tooltip>
        )}
      </div>
    </div>
  )
}
