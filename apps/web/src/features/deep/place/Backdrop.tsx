import { useRef } from 'react'
import type { SleeperId } from '@hollowtide/contracts'
import { calmLook } from '../../battle/boss/calm'
import { BossScene } from '../../battle/boss/BossScene'
import { SHOWS } from '../../battle/boss/registry'
import { SleeperFigure } from '../../battle/boss/SleeperFigure'
import type { Point } from '../../battle/boss/types'
import { STILL } from '../../battle/camera'
import { scaleFor } from '../../battle/stage/layout'
import { useViewport } from '../../hub/viewport'
import type { Mood } from '../sleepers'
import { useGaze } from '../useGaze'
import '../../battle/stage/stage.css'

// From here on the papers hang beside it, not below it
const BESIDE_FROM = 1000
const STANDS = { beside: { share: 0.7, feet: 0.86 }, above: { share: 0.5, feet: 0.4 } }
// Towards the papers, while no mouse moves
const HOME: Point = [-0.4, 0.4]

// Its own seabed, and itself in the middle of it
export function Backdrop({ id, mood }: { id: SleeperId; mood: Mood }) {
  const { width, height } = useViewport()
  const eyes = useRef<HTMLSpanElement>(null)
  const gaze = useGaze(eyes, undefined, HOME)
  const show = SHOWS[id]
  const { share, feet } = STANDS[width >= BESIDE_FROM ? 'beside' : 'above']
  const scale = scaleFor(width, height, window.devicePixelRatio)
  // Never lower than its sky reaches
  const spot: Point = [Math.round(width * share) + (show.stands.resting ?? 0) * scale, Math.min(Math.round(height * feet), show.scene.feet * scale)]
  const look = calmLook(show, mood === 'asleep' ? { phase: 3, asleep: true } : {})
  return (
    <div className="resting-scene" data-mood={mood} aria-hidden>
      <BossScene show={show} phase={look.phase} spot={spot} scale={scale} pan={0} dim={false} view={STILL} top={0} screen={{ width, height }} lens={{}} still />
      <span ref={eyes} className="resting-eyes" style={{ left: spot[0], top: spot[1] - 100 * scale }} />
      <SleeperFigure show={show} look={look} pixel={`${scale}px`} gaze={gaze} style={{ left: spot[0], top: spot[1] }} />
    </div>
  )
}
