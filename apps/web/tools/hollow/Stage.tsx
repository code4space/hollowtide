import { useCallback, useEffect } from 'react'
import type { PlaceId } from '@hollowtide/contracts'
import { HOLLOWS } from '../../src/features/gacha/scene/hollows'
import { Backdrop } from '../../src/stage/Backdrop'
import { useStage } from '../../src/stage/useStage'
import type { Troupe } from './Troupe'

// Only the picture, without the page around it
export function Stage({ troupe, place }: { troupe: Troupe; place: PlaceId }) {
  const { canvas, play, view } = useStage(useCallback(() => HOLLOWS[place](troupe.director), [troupe, place]))
  useEffect(() => { if (play) troupe.enter(play) }, [troupe, play])
  return <Backdrop canvas={canvas} view={view} ready={play !== null} colors={['#0c2030', '#8fae8c', '#1f4a4b']} />
}
