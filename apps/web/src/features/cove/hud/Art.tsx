import { useEffect, useRef, useState } from 'react'
import { makeSheet, packPalette } from '../../hub/scene/canvas'
import { loadCove } from '../scene/data'
import { Icon } from '../../../ui/Icon'

// Shows the stand-in while a picture is not drawn yet
export function Art({ src, standIn, size = 24 }: { src: string; standIn: string; size?: number }) {
  const [missing, setMissing] = useState(false)
  return missing ? <Icon src={standIn} size={size} /> : <img src={src} alt="" width={size} height={size} className="icon" draggable={false} onError={() => setMissing(true)} />
}

const DAY = 2
async function drawFind(canvas: HTMLCanvasElement, id: string) {
  const data = await loadCove()
  const info = data.sprites[`find-${id}`]
  const ctx = canvas.getContext('2d')
  if (!info || !ctx) return
  const { at: [left, top, width, height], sheet } = info
  const { data: indices, width: across, palettes } = data.sheets[sheet]!
  const inks = packPalette(palettes[DAY]!)
  const { canvas: source, ctx: own } = makeSheet(width, height)
  const image = own.createImageData(width, height)
  const pixels = new Uint32Array(image.data.buffer)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) pixels[y * width + x] = inks[indices[(top + y) * across + left + x]!]!
  own.putImageData(image, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(source, Math.floor((canvas.width - width) / 2), Math.floor((canvas.height - height) / 2))
}

const ROOM = 20
// A find in daylight, from the same sheet as the scene
export function FindPicture({ id, scale = 3 }: { id: string; scale?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (canvas.current) void drawFind(canvas.current, id).catch(() => undefined)
  }, [id])
  return <canvas ref={canvas} className="cove-find-picture" width={ROOM} height={ROOM} style={{ width: ROOM * scale, height: ROOM * scale }} aria-hidden />
}
