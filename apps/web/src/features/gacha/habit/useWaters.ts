import { useEffect, useState, type RefObject } from 'react'
import type { GachaState, PlaceView } from '@hollowtide/contracts'
import type { Spot } from '../../../stage/canvas'
import type { View } from '../../../stage/view'
import type { HollowScene } from '../scene/hollow'

interface Touchable { shapes: readonly Spot[]; glint: Spot | null }
const NOTHING: Touchable = { shapes: [], glint: null }
// Half a finger above the belt
const CLEAR = 34
// A small screen has the belt where the glint lies
const above = ([x, y]: Spot, foot: HTMLElement | null): Spot => [x, foot ? Math.min(y, foot.offsetTop - CLEAR) : y]

// Tells the scene what waits in it, and learns where a finger may find it
export function useWaters(scene: HollowScene | null, { shadows }: Pick<GachaState, 'shadows'>, { look, lens }: Pick<PlaceView, 'look' | 'lens'>, view: View, foot: RefObject<HTMLElement | null>): Touchable {
  const [touchable, setTouchable] = useState(NOTHING)
  useEffect(() => scene?.lens?.(lens), [scene, lens])
  useEffect(() => {
    scene?.shadows?.(shadows?.options ?? null, shadows?.tier)
    scene?.finding?.(look)
    // The scene learns a new size only after this page
    const place = () => {
      const spot = look ? scene?.findingSpot?.() : null
      setTouchable({ shapes: (shadows && scene?.shadowSpots?.()) || [], glint: spot ? above(spot, foot.current) : null })
    }
    const frame = requestAnimationFrame(place)
    // The belt is not always the same height
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place)
    if (foot.current) watch?.observe(foot.current)
    return () => {
      cancelAnimationFrame(frame)
      watch?.disconnect()
    }
  }, [scene, shadows, look, view, foot])
  return touchable
}
