import type { CSSProperties } from 'react'
import type { BattleView, BossPhase } from '@hollowtide/contracts'
import { cssOf, sceneView, type View } from '../camera'
import { pictureOf } from './registry'
import type { Layer, Point, SleeperShow } from './types'

interface Props {
  show: SleeperShow
  // None at a resting place
  battle?: BattleView
  phase: BossPhase
  // Feet of the lead on the screen
  spot: Point
  scale: number
  pan: number
  dim: boolean
  view: View
  top: number
  screen: { width: number; height: number }
  lens: CSSProperties
  still: boolean
}

function leftOf({ from, x = 0, w }: Layer, screen: number, lead: number, s: number) {
  if (from === 'left') return x * s
  if (from === 'right') return screen - (w + x) * s
  return from === 'lead' ? lead + x * s : Math.round((screen - w * s) / 2) + x * s
}

// Its own seabed, a few sheets deep
export function BossScene({ show, battle, phase, spot: [leadX, feet], scale, pan, dim, view, top, screen, lens, still }: Props) {
  const { scene } = show
  const above = scene.sky?.(phase)
  const line = (above || scene.level ? top : 0) + feet - scene.feet * scale
  const layer = (one: Layer) => {
    // Small pictures reach across wide screens
    const size = one.from === 'middle' ? Math.max(scale, Math.ceil(screen.width / one.w)) : scale
    const style: CSSProperties = {
      left: leftOf(one, screen.width, leadX, size), top: one.from === 'middle' ? line + one.y * scale - (size - scale) * (scene.feet - one.y) : line + one.y * scale, width: one.w * size, height: one.h * size,
      backgroundImage: `url(${pictureOf(show.id, one.picture)})`, transform: `translate3d(${still ? 0 : Math.round(-pan * one.drift * 3) * scale}px, 0, 0)`, ...one.style,
    }
    return <i key={`${one.picture} ${one.x ?? ''}`} className={`boss-layer ${one.className ?? ''}`} style={style} />
  }
  const layers = scene.layers(phase, battle)
  return (
    <>
      <div className="scene boss-scene" data-dim={dim} data-phase={phase} data-near={view.zoom > 1} style={{ ...lens, '--s': `${scale}px`, background: above ? `linear-gradient(${above} ${line + scene.feet * scale}px, ${scene.floor(phase)} 0)` : scene.floor(phase) } as CSSProperties} aria-hidden>
        <div key={phase} className="scene-lens boss-lens" style={{ transform: cssOf(sceneView(view, top, screen)) }}>{layers.filter(({ before }) => !before).map(layer)}</div>
      </div>
      <div className="boss-near" data-dim={dim} style={{ '--s': `${scale}px` } as CSSProperties} aria-hidden>{layers.filter(({ before }) => before).map(layer)}</div>
    </>
  )
}
