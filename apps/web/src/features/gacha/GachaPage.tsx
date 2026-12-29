import { useCallback, useEffect, type CSSProperties, type PointerEvent } from 'react'
import { useGetGachaQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { usePart } from '../../audio/usePart'
import { Screen } from '../../ui/Screen'
import { QueryState } from '../../ui/states'
import { Backdrop } from '../../stage/Backdrop'
import { useStage } from '../../stage/useStage'
import { GladeView } from './GladeView'
import { HOLLOWS } from './scene/hollows'
import { sizeOf, spotOf } from './scene/layout'
import type { Snapshot } from './show/Director'
import { SOUNDS_OF } from './show/sounds'
import { isGreatest } from './show/script'
import { useVisit } from './useVisit'
import './gacha.css'
import './board.css'
import './belt.css'
import './travel/travel.css'
import './habit/habit.css'
import './calling/calling.css'

const TWILIGHT = ['#0c2030', '#8fae8c', '#1f4a4b'] as const

// For the rare even the frame of the page keeps quiet
function isHushed({ act, stage, told }: Snapshot) {
  if (act.kind === 'answer') return !told && act.join !== null && act.join.idea !== 'hop'
  return act.kind === 'reveal' && act.script.grade >= 4 && stage !== 'climbing' && (stage !== 'named' || isGreatest(act.script.grade))
}

export default function GachaPage() {
  const gacha = useGetGachaQuery()
  const { visit, show, trouble, entered } = useVisit(gacha.data)
  const { director } = visit
  const hollow = gacha.data?.place ?? 'glade'
  const { track, part } = SOUNDS_OF[hollow]
  useEffect(() => audio.prepareCatching(), [])
  usePart(part)
  const { canvas, play, view } = useStage(useCallback(() => HOLLOWS[hollow](director), [hollow, director]))

  const name = gacha.data?.places.find(({ id }) => id === hollow)?.name ?? 'Encounter'
  const [x, y] = spotOf(view)
  const place = { '--spot-x': `${x}px`, '--spot-y': `${y}px`, '--dot': `${view.scale}px` } as CSSProperties
  const follow = ({ clientX, clientY, pointerType }: PointerEvent) => {
    if (pointerType === 'mouse') play?.point([clientX, clientY])
  }

  return (
    <Screen title={name} scene="glade/sky" clearScene track={track} testId="screen-encounter">
      <Backdrop canvas={canvas} view={view} ready={play !== null} colors={TWILIGHT} />
      <div className="glade" style={place} data-size={sizeOf(view)} data-hush={isHushed(show)} onPointerMove={follow} onPointerLeave={() => play?.point(null)}>
        <QueryState query={gacha} skeleton={<p className="pill glade-wait" role="status" data-testid="skeleton">Listening to the reeds...</p>}>
          {(state) => entered && <GladeView state={state} visit={visit} show={show} trouble={trouble} glade={play} view={view} />}
        </QueryState>
      </div>
    </Screen>
  )
}
