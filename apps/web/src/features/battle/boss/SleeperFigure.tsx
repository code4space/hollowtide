import type { CSSProperties } from 'react'
import { BossFigure } from './BossFigure'
import { pictureOf } from './registry'
import type { Look, Point, SleeperShow } from './types'
import './boss.css'

interface Props {
  show: SleeperShow
  look: Look
  // One drawn pixel, in any CSS length
  pixel: string
  gaze?: Point
  style?: CSSProperties
}

// The giant alone, outside of a fight. Its feet stand on the spot
export function SleeperFigure({ show, look, pixel, gaze = [0, 0], style }: Props) {
  const [giant] = show.figures
  if (giant?.kind !== 'giant') return null
  const facts = show.sheets[giant.sheet(look)]
  if (!facts) return null
  const drawn = (pixels: number) => `calc(${pixels} * ${pixel})`
  const pose = giant.rest(look)
  const { lights, overlay } = giant
  return (
    <div className="giant" style={{ '--z': 0, '--s': pixel, ...style } as CSSProperties} aria-hidden>
      <div className="giant-body" style={{ width: drawn(facts.width), height: drawn(facts.height), left: drawn(-facts.centerX), top: drawn(-facts.baseline) }}>
        <BossFigure url={pictureOf(show.id, giant.sheet(look))} facts={facts} pose={giant.poses[pose]!} poseKey={pose} eyes={giant.eyes} slit={giant.eyes?.slit(look)} gaze={gaze} blinks={!look.asleep} lights={lights} burning={lights && (() => lights.lit(look, pose, Infinity))} overlay={overlay} overlayState={overlay?.state(look)} pace={1} />
      </div>
    </div>
  )
}
