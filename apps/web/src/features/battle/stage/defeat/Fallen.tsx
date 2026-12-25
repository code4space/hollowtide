import { useEffect, useRef } from 'react'
import { useAppSelector } from '../../../../app/store'
import { prefersReducedMotion } from '../../../../lib/motion'
import { F } from '../../../../life/frames'
import { borrow, type Dress, type Sheets } from '../../../../life/sheets'
import { drawFall, emptyBoard } from './falls'
import { BOARD, bodyFrom, FIELD, painter, type PixelBody } from './pixels'
import type { DefeatStyle } from './styles'
import './defeat.css'

interface Props {
  form: string
  dress: Dress
  back: boolean
  style: DefeatStyle
  seconds: number
  // Falls, gets up again, or has been lying there
  way: 'down' | 'up' | 'still'
}

// The body as it was when the blow landed
function bodyOf(sheets: Sheets, back: boolean): PixelBody | null {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = FIELD.cell
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return null
  sheets.paint(context, F.hurt, back, 0, 0)
  return bodyFrom(context.getImageData(0, 0, FIELD.cell, FIELD.cell).data)
}

// Away from whoever struck
const mirrored = (body: PixelBody): PixelBody => ({ ...body, x: body.x.map((x) => BOARD.width - 1 - x), left: BOARD.width - 1 - body.right, right: BOARD.width - 1 - body.left })

export function Fallen({ form, dress: { skin = false, accessory = false }, back, style, seconds, way }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pace = useAppSelector((state) => (state.settings.battleSpeed === '2x' ? 2 : 1))
  const length = useRef(seconds)
  useEffect(() => {
    length.current = (seconds * 1000) / pace
  })

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    const { sheets, giveBack } = borrow(form, { skin, accessory })
    let [request, live] = [0, true]
    const show = (body: PixelBody, t: number) => {
      const pixels = emptyBoard()
      const put = painter(pixels)
      drawFall(style, body, t, back ? (x, y, r, g, b) => put(BOARD.width - 1 - x, y, r, g, b) : put)
      context.putImageData(new ImageData(pixels, BOARD.width, BOARD.height), 0, 0)
    }
    void sheets.loaded.then(() => {
      const seen = live && sheets.ready ? bodyOf(sheets, back) : null
      if (!seen) return
      const body = back ? mirrored(seen) : seen
      if (way === 'still' || prefersReducedMotion()) return show(body, way === 'up' ? 0 : 1)
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, now - start) / length.current)
        show(body, way === 'up' ? 1 - t : t)
        if (t < 1) request = requestAnimationFrame(step)
      }
      show(body, way === 'up' ? 1 : 0)
      request = requestAnimationFrame(step)
    })
    return () => {
      live = false
      cancelAnimationFrame(request)
      giveBack()
    }
  }, [form, skin, accessory, back, style, way])

  return (
    <span className="fallen" data-style={style} data-way={way} data-testid="fallen" aria-hidden>
      <canvas ref={canvas} width={BOARD.width} height={BOARD.height} />
    </span>
  )
}
