import type { CSSProperties } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { useViewport } from '../../../hub/viewport'
import { STILL } from '../../camera'
import { scaleFor, WIDE_FROM } from '../../stage/layout'
import { BossFigure } from '../BossFigure'
import { BossScene } from '../BossScene'
import { foesOf, lookOf } from '../figure'
import { pictureOf } from '../registry'
import type { Point, SleeperShow } from '../types'
import '../boss.css'
import '../../stage/stage.css'

// Looks out between two of the team, its feet behind the cards
const ASIDE = 52
const FEET = { wide: 0.6, narrow: 0.46 }

// The place as the fight left it: the giant asleep, or still awake
export function SleeperBackdrop({ show, battle }: { show: SleeperShow; battle: BattleView }) {
  const { width, height } = useViewport()
  const [giant] = show.figures
  const lead = foesOf(battle)[0]!
  const look = lookOf(battle, lead, true)
  const scale = scaleFor(width, height, window.devicePixelRatio)
  const wide = width >= WIDE_FROM
  const spot: Point = [Math.round(width / 2) + (wide ? ASIDE * scale : 0), Math.round(height * FEET[wide ? 'wide' : 'narrow'])]
  const facts = giant?.kind === 'giant' ? show.sheets[giant.sheet(look)] : undefined
  const lights = giant?.kind === 'giant' ? giant.lights : undefined
  return (
    <div className="sleeper-backdrop" aria-hidden>
      <BossScene show={show} battle={battle} phase={look.phase} spot={spot} scale={scale} pan={0} dim={false} view={STILL} top={0} screen={{ width, height }} lens={{}} still />
      {giant?.kind === 'giant' && facts && (
        <div className="giant" style={{ left: spot[0], top: spot[1], '--z': 0, '--s': `${scale}px` } as CSSProperties}>
          <div className="giant-body" style={{ width: facts.width * scale, height: facts.height * scale, left: -facts.centerX * scale, top: -facts.baseline * scale }}>
            <BossFigure url={pictureOf(show.id, giant.sheet(look))} facts={facts} pose={giant.poses[giant.rest(look)]!} poseKey={giant.rest(look)} eyes={giant.eyes} slit={giant.eyes?.slit(look)} gaze={[0, 0.8]} blinks={!look.asleep} lights={lights} burning={lights && (() => lights.lit(look, giant.rest(look), Infinity))} overlay={giant.overlay} overlayState={giant.overlay?.state(look)} pace={1} />
          </div>
        </div>
      )}
    </div>
  )
}
