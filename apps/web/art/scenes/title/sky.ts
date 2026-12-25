import { dither, type Ramp } from '../kit/color.ts'
import { saveImage } from './sheet.ts'

// Four pixels wide, the dither pattern repeats
export const skyStrip = (file: string, ramp: Ramp, height: number) =>
  saveImage(file, 4, height, (layer) => layer.fill(0, 0, 3, height - 1, (x, y) => dither(ramp, y / (height - 1), x, y)))
