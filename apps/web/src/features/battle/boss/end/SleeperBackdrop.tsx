import type { BattleView } from '@hollowtide/contracts'
import { useViewport } from '../../../hub/viewport'
import { STILL } from '../../camera'
import { scaleFor, WIDE_FROM } from '../../stage/layout'
import { BossScene } from '../BossScene'
import { foesOf, lookOf } from '../figure'
import { SleeperFigure } from '../SleeperFigure'
import type { Point, SleeperShow } from '../types'
import '../../stage/stage.css'

// Looks out between two of the team, its feet behind the cards
const ASIDE = 52
const FEET = { wide: 0.6, narrow: 0.46 }

// The place as the fight left it: the giant asleep, or still awake
export function SleeperBackdrop({ show, battle }: { show: SleeperShow; battle: BattleView }) {
  const { width, height } = useViewport()
  const look = lookOf(battle, foesOf(battle)[0]!, true)
  const scale = scaleFor(width, height, window.devicePixelRatio)
  const wide = width >= WIDE_FROM
  const spot: Point = [Math.round(width / 2) + (wide ? ASIDE * scale : 0), Math.round(height * FEET[wide ? 'wide' : 'narrow'])]
  return (
    <div className="sleeper-backdrop" aria-hidden>
      <BossScene show={show} battle={battle} phase={look.phase} spot={spot} scale={scale} pan={0} dim={false} view={STILL} top={0} screen={{ width, height }} lens={{}} still />
      <SleeperFigure show={show} look={look} pixel={`${scale}px`} gaze={[0, 0.8]} style={{ left: spot[0], top: spot[1] }} />
    </div>
  )
}
