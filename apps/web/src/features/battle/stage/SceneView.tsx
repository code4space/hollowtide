import type { CSSProperties } from 'react'
import { sceneOf } from '../../../lib/art'
import { SCENE, type Box } from './layout'

interface Props {
  name: string
  box: Box & { scale: number }
  // Where the camera leans, -2 to 2
  pan: number
  dim: boolean
  heat: boolean
}

// Sky and ground move apart a little
export function SceneView({ name, box, pan, dim, heat }: Props) {
  const horizon = SCENE.ground * box.scale
  const picture = (top: number, height: number): CSSProperties => ({
    top: box.y + top, height, backgroundImage: `url(${sceneOf(name)})`, backgroundSize: `${box.w}px ${box.h}px`, backgroundPosition: `${box.x}px ${-top}px`,
  })
  const layer = (top: number, height: number, way: number) => ({ ...picture(top, height), transform: `translateX(${-pan * way * box.scale}px)` })
  return (
    <div className="scene" data-dim={dim} style={{ '--s': `${box.scale}px` } as CSSProperties} aria-hidden>
      <div className="scene-layer" style={layer(0, horizon, 1)}>
        {heat && <i className="shimmer" style={{ ...picture(0, horizon), top: 0 }} />}
      </div>
      <div className="scene-layer" style={layer(horizon, box.h - horizon, 2)} />
    </div>
  )
}
