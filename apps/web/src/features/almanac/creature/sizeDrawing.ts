import type { heightsIn } from './size'

const FRAME = 96
const INK = '#5a4668'
const LINE = '#b89a68'

interface Shape { canvas: HTMLCanvasElement; left: number; top: number; width: number; height: number }

async function load(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

// Cuts away the empty rim, so the height is the height of the body
function shapeOf(image: HTMLImageElement, width: number, height: number, flat: string | null): Shape {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(image, 0, 0, width, height, 0, 0, width, height)
  const { data } = ctx.getImageData(0, 0, width, height)
  let [left, top, right, bottom] = [width, height, 0, 0]
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3]! < 100) continue
    ;[left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)]
  }
  if (flat) {
    ctx.globalCompositeOperation = 'source-in'
    ctx.fillStyle = flat
    ctx.fillRect(0, 0, width, height)
  }
  return { canvas, left, top, width: right - left + 1, height: bottom - top + 1 }
}

export async function drawChart(sheet: string, { person, kin, metre }: ReturnType<typeof heightsIn>) {
  const [kinArt, personArt] = await Promise.all([load(sheet), load('/book/drifter.png')])
  const [one, other] = [shapeOf(personArt, personArt.width, personArt.height, INK), shapeOf(kinArt, FRAME, FRAME, null)]
  return (ctx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {
    const floor = height - 3
    ctx.clearRect(0, 0, width, height)
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = LINE
    ctx.fillRect(0, floor, width, 1)
    // One line for every metre, beside giants for every ten
    const step = metre * (metre < 3 ? 10 : 1)
    for (let i = 1; i * step < floor; i++) for (let x = i % 5 ? 2 : 0; x < width; x += 4) ctx.fillRect(x, Math.round(floor - i * step), 1, 1)
    const put = ({ canvas, left, top, width: wide, height: tall }: Shape, middle: number, size: number) => {
      const breadth = Math.max(1, Math.round((wide / tall) * size))
      ctx.drawImage(canvas, left, top, wide, tall, Math.round(middle - breadth / 2), floor - size, breadth, size)
    }
    put(one, 26, person)
    put(other, 84, kin)
  }
}
