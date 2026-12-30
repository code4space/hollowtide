import { useEffect, useRef } from 'react'
import { heightsIn, metresOf } from './size'
import { drawChart } from './sizeDrawing'

const ROOM = { width: 132, height: 52 }

export function SizeChart({ picture, name, size }: { picture: string; name: string; size: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const metres = metresOf(size)

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx || !metres) return
    let gone = false
    void drawChart(picture, heightsIn(ROOM.height - 6, metres)).then((paint) => { if (!gone) paint(ctx, ROOM) }).catch(() => undefined)
    return () => { gone = true }
  }, [picture, metres])

  return (
    <figcaption className="size-chart">
      {metres > 0 && <canvas ref={canvas} className="size-drawing" {...ROOM} role="img" aria-label={`${name} beside a grown drifter`} />}
      <span className="size-words">
        <span className="type-label">Beside a drifter</span>
        <strong>{size}</strong>
      </span>
    </figcaption>
  )
}
