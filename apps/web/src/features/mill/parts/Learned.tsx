import { useEffect, useEffectEvent } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { Bar } from '../../../ui/Bar'
import { useClimb } from './useClimb'

interface Props { creature: CreatureView; levelBefore: number; gained: number; delay?: number; rush?: boolean; onDone?: () => void }

// Level and experience, going up before your eyes
export function Learned({ creature, levelBefore, gained, delay, rush = false, onDone }: Props) {
  const climb = useClimb(creature, gained, delay)
  const settle = useEffectEvent(() => onDone?.())
  const hurry = useEffectEvent(climb.finish)
  useEffect(() => { if (climb.done) settle() }, [climb.done])
  useEffect(() => { if (rush) hurry() }, [rush])
  return (
    <div className="mill-learned">
      <p aria-hidden>
        <span key={climb.level} className="mill-level" data-rung={climb.rung > 0 || undefined}>Level {climb.level}{climb.rung > 0 && <small>+{climb.rung}</small>}</span>
        <span className="num">+{climb.counted} EXP</span>
      </p>
      <span aria-hidden><Bar label="Experience" value={climb.share} max={100} /></span>
      <p className="sr-only" role="status">{climb.done && (creature.level > levelBefore ? `Level ${levelBefore} to ${creature.level}, ${gained} experience` : `Level ${creature.level}, ${gained} experience`)}</p>
    </div>
  )
}
