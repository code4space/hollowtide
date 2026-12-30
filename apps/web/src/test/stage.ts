import type { Body, Cast } from '../features/battle/fx/show/cast'

// Notes what is drawn, and rejects what cannot be drawn
export function paper() {
  const calls: number[][] = []
  const note = (...values: unknown[]) => {
    const numbers = values.filter((value) => typeof value === 'number')
    if (!numbers.every(Number.isFinite)) throw new Error(`Drawn at ${numbers.join()}`)
    calls.push(numbers)
  }
  const context = new Proxy({ globalAlpha: 1, fillStyle: '', globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
    get: (own, key: string) => (key in own ? own[key] : note),
    set: (own, key: string, value) => { own[key] = value; return true },
  })
  return { context: context as unknown as CanvasRenderingContext2D, calls }
}

const body = (id: string, side: 0 | 1, x: number, feet: number): Body => ({ id, side, x, feet, y: feet - 34, top: feet - 70, w: 60, h: 70, look: null, sprite: 'brinepup' })
export function castAt(side: 0 | 1, wide: boolean, alone = false): Cast {
  const row = (own: 0 | 1) => [0, 1, 2].slice(0, alone ? 1 : 3).map((i) => body(`${own}${i}`, own, (own === 0 || !wide ? 50 : 300) + i * 70, own === 0 && !wide ? 260 : 150 + i * 4))
  const [team, foes] = [row(side), row(side === 0 ? 1 : 0)]
  const middle = (all: Body[]) => ({ ...all[0]!, id: 'middle', x: all.reduce((sum, { x }) => sum + x, 0) / all.length, w: 60 + 70 * (all.length - 1) })
  return { me: team[0]!, target: foes[0]!, team, foes, teamMid: middle(team), foeMid: middle(foes), ahead: side === 0 ? 1 : -1, wide, width: wide ? 520 : 200, height: wide ? 220 : 340, sheetOf: () => undefined }
}
