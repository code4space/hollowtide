import type { CSSProperties } from 'react'
import type { Element } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { BEATS, beatenBy, beats, capital } from '../../../lib/elements'
import { elementIcon } from '../../../lib/art'
import { WHEEL } from './faces'
import { saidOf } from './words'

const REACH = 40
const spotOf = (element: Element) => {
  const angle = (WHEEL.indexOf(element) / WHEEL.length) * 2 * Math.PI - Math.PI / 2
  return { x: 50 + REACH * Math.cos(angle), y: 50 + REACH * Math.sin(angle) }
}

const relationOf = (element: Element, chosen: Element) =>
  (element === chosen ? 'chosen' : beats(chosen, element) ? 'prey' : beats(element, chosen) ? 'hunter' : undefined)

// Runs from the winner to the loser
function Arrow({ from, to, kind }: { from: Element; to: Element; kind: 'prey' | 'hunter' }) {
  const [a, b] = [spotOf(from), spotOf(to)]
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const length = Math.hypot(dx, dy)
  return (
    <span
      className="wheel-arrow"
      data-kind={kind}
      style={{ left: `${a.x}%`, top: `${a.y}%`, width: `${length}%`, rotate: `${Math.atan2(dy, dx)}rad` } as CSSProperties}
      aria-hidden
    >
      <i /><i /><i />
    </span>
  )
}

export function Wheel({ chosen, onChoose }: { chosen: Element; onChoose: (element: Element) => void }) {
  return (
    <div className="wheel" role="group" aria-label="The ten elements">
      {BEATS[chosen].map((prey) => <Arrow key={`${chosen}-${prey}`} from={chosen} to={prey} kind="prey" />)}
      {beatenBy(chosen).map((hunter) => <Arrow key={`${hunter}-${chosen}`} from={hunter} to={chosen} kind="hunter" />)}
      {WHEEL.map((element) => {
        const { x, y } = spotOf(element)
        return (
          <button
            key={element}
            type="button"
            className="wheel-element"
            style={{ left: `${x}%`, top: `${y}%` }}
            data-element={element}
            data-relation={relationOf(element, chosen)}
            aria-pressed={element === chosen}
            aria-label={saidOf(element)}
            onClick={() => {
              audio.play('sortTurn')
              onChoose(element)
            }}
            data-testid={`wheel-${element}`}
          >
            <img src={elementIcon(element)} alt="" width={24} height={24} />
            <span>{capital(element)}</span>
          </button>
        )
      })}
    </div>
  )
}
