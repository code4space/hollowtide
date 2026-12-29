import type { Element } from '@hollowtide/contracts'
import type { Ctx } from '../../hub/scene/canvas'

// As in styles/tokens.css
const INKS: Record<Element, readonly [ink: string, line: string]> = {
  tide: ['#5aa9ee', '#1d5c9e'], ember: ['#ff7a45', '#a83212'], bloom: ['#6cc95a', '#2c7033'], gale: ['#a9dcd6', '#3f7f83'], stone: ['#d3b78f', '#6a4c2c'],
  spark: ['#ffd84a', '#a17400'], frost: ['#cdeefb', '#4d8fb5'], venom: ['#b673d6', '#5b2478'], gloom: ['#8d84c4', '#211c3a'], lumen: ['#fff0a8', '#b08a2a'],
}
const GLYPHS = [['..xx..', '..x.x.', '..x..x', '..x...', 'xxx...', 'xxx...'], ['.xxxxx', '.x...x', '.x...x', '.x...x', 'xx..xx', 'xx..xx']] as const

interface Note { x: number; y: number; age: number; beat: number; element: Element; glyph: 0 | 1 }
const LIFE = 3.4
const MOST = 24

// Songs rise from the beam in the colour of the singer
export class Notes {
  private notes: Note[] = []
  private count = 0

  add(x: number, y: number, element: Element) {
    if (this.notes.length >= MOST) return
    this.count++
    this.notes.push({ x, y, age: 0, beat: this.count * 1.7, element, glyph: this.count % 2 ? 0 : 1 })
  }

  step(dt: number) {
    for (const note of this.notes) {
      note.age += dt
      note.y -= dt * (17 - note.age * 2)
      note.x += dt * 5
    }
    this.notes = this.notes.filter(({ age }) => age < LIFE)
  }

  clear() { this.notes = [] }

  draw(ctx: Ctx, left: number, top: number) {
    for (const { x, y, age, beat, element, glyph } of this.notes) {
      ctx.globalAlpha = age > LIFE * 0.7 ? 0.5 : 1
      this.stamp(ctx, glyph, Math.round(x + Math.sin(age * 2.6 + beat) * 5 - left), Math.round(y - top), INKS[element])
    }
    ctx.globalAlpha = 1
  }

  private stamp(ctx: Ctx, glyph: 0 | 1, x: number, y: number, [ink, line]: readonly [string, string]) {
    const paint = (color: string, dx: number, dy: number) => {
      ctx.fillStyle = color
      GLYPHS[glyph].forEach((row, r) => [...row].forEach((letter, c) => { if (letter === 'x') ctx.fillRect(x + c + dx, y + r + dy, 1, 1) }))
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) paint(line, dx, dy)
    paint(ink, 0, 0)
  }
}
