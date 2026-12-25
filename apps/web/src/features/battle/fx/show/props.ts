import PIECES from './props.json'

export interface Piece { image: CanvasImageSource; x: number; y: number; w: number; h: number; frames: number }
export type PropName = keyof typeof PIECES

const SHEET = '/battle/props.png'
let sheet: HTMLImageElement | null = null
let ready = false

// Asked for when a fight begins, so that nothing is late
export async function loadProps() {
  if (sheet || typeof Image === 'undefined') return
  sheet = new Image()
  sheet.src = SHEET
  try {
    await sheet.decode?.()
    ready = true
  } catch {
    sheet = null
  }
}

export function pieceOf(name: string): Piece | null {
  const spot = (PIECES as unknown as Record<string, readonly number[]>)[name]
  if (!sheet || !ready || !spot) return null
  const [x, y, w, h, frames] = spot as [number, number, number, number, number]
  return { image: sheet, x, y, w, h, frames }
}
export const sizeOf = (name: PropName) => {
  const [, , w, h] = (PIECES as unknown as Record<string, readonly number[]>)[name]!
  return { w: w!, h: h! }
}
