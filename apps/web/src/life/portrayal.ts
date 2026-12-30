import type { Shown } from './body'
import { CELL } from './frames'
import type { Sheets } from './sheets'
import { Signs, type Sign } from './signs'

// Room around the frame for leaps, steps and signs
export const ROOM = { side: 28, above: 34, below: 8 }
export const BOARD = { width: CELL + ROOM.side * 2, height: CELL + ROOM.above + ROOM.below }

// Pixel grids look best when bodies stretch in small steps
const STEPS = 48
const stepped = (value: number) => Math.round(value * STEPS) / STEPS

export function placeBody(ctx: CanvasRenderingContext2D, { dx, lift, lean, wide, tall, thin, flip }: Shown, x: number, y: number) {
  ctx.translate(Math.round(x + dx), Math.round(y - lift))
  ctx.transform((flip ? -1 : 1) * stepped(wide * thin), 0, -stepped(lean), stepped(tall), 0, 0)
}

// Paints one creature on a canvas of its own, and only when something changed
export class Portrayal {
  private readonly ctx: CanvasRenderingContext2D | null
  private readonly signs = new Signs()
  private seen = ''

  constructor(board: HTMLCanvasElement) {
    board.width = BOARD.width
    board.height = BOARD.height
    this.ctx = board.getContext('2d')
    if (this.ctx) this.ctx.imageSmoothingEnabled = false
  }

  sign(sign: Sign, { shown, height }: { shown: Shown; height: number }) {
    const ahead = shown.flip === shown.back ? -1 : 1
    this.signs.add(sign, ROOM.side + CELL / 2 + shown.dx + ahead * 12, Math.max(12, ROOM.above + CELL - 6 - height * 0.96 - shown.lift), ahead * 4)
  }

  step(dt: number) {
    this.signs.step(dt)
  }

  draw(sheets: Sheets, shown: Shown) {
    const { ctx } = this
    if (!ctx || !sheets.ready) return
    const { dx, lift, lean, wide, tall, thin, flip, back, frame } = shown
    const looks = [Math.round(dx), Math.round(lift), stepped(lean), stepped(wide * thin), stepped(tall), flip, back, frame, sheets.lively].join()
    if (looks === this.seen && !this.signs.any) return
    this.seen = this.signs.any ? '' : looks
    ctx.clearRect(0, 0, BOARD.width, BOARD.height)
    ctx.save()
    placeBody(ctx, shown, ROOM.side + CELL / 2, ROOM.above + sheets.feet)
    sheets.paint(ctx, frame, back, -CELL / 2, -sheets.feet)
    ctx.restore()
    this.signs.draw(ctx)
  }
}
