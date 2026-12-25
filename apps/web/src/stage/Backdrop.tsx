import type { CSSProperties, RefObject } from 'react'
import type { View } from './view'
import './stage.css'

interface Props {
  canvas: RefObject<HTMLCanvasElement | null>
  view: View
  ready: boolean
  // Shown until the first picture is painted
  colors: readonly [string, string, string]
}

export function Backdrop({ canvas, view, ready, colors: [high, low, floor] }: Props) {
  const style = { '--high': high, '--low': low, '--floor': floor } as CSSProperties
  return (
    <div className="backdrop" style={style} data-ready={ready} aria-hidden>
      <canvas ref={canvas} width={view.width} height={view.height} style={{ width: view.width * view.scale, height: view.height * view.scale }} />
    </div>
  )
}
