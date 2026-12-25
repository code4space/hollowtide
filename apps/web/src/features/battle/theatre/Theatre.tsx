import { useCallback, useEffect } from 'react'
import type { Rehearsal } from '@hollowtide/contracts'
import type { Aiming } from '../stage/Stage'
import { Stage } from '../stage/Stage'
import { useStageSize } from '../stage/useStageSize'
import { usePlayback } from '../usePlayback'
import '../battle.css'

const NOBODY: Aiming = { legal: [], reached: [], main: null, friendly: [], forecast: new Map() }
const nothing = () => {}

interface Props {
  rehearsal: Rehearsal
  // Another number plays it again
  take?: number
  onEnd?: () => void
}

// One move on the real stage, with nobody at the controls
export function Theatre({ rehearsal, take = 0, onEnd }: Props) {
  const { battle, after, events } = rehearsal
  const stage = useStageSize()
  const { shown, frame, sheets, playing, play, reset } = usePlayback('1x')
  const start = useCallback(() => {
    reset(battle)
    play(battle, { battle: after, events })
  }, [battle, after, events, play, reset])
  useEffect(start, [start, take])
  const over = Boolean(shown) && !playing && sheets.ready
  useEffect(() => {
    if (over) onEnd?.()
  }, [over, onEnd])

  return (
    <div className="battle theatre" data-speed="1x" data-over={over || undefined} data-testid="theatre">
      <Stage
        battle={shown ?? battle} frame={frame} stage={stage} sheets={sheets} aiming={NOBODY} lookedAt={null}
        onPress={nothing} onHold={nothing} onPoint={nothing} onLeave={nothing} onField={nothing}
      />
    </div>
  )
}
