interface Size {
  width: number
  height: number
}

// Accept a hairline rather than a much larger step
const TOLERANCE = 0.04

export function coverScale(picture: Size, view: Size, ratio = 1): number {
  const needed = Math.max(view.width / picture.width, view.height / picture.height) * ratio
  return Math.max(1, Math.ceil(needed - TOLERANCE)) / ratio
}
