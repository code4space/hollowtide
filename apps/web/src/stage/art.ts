import type { Ctx, Spot } from './canvas'

interface PieceInfo { sheet: string; at: readonly [x: number, y: number, width: number, height: number]; foot: Spot; marks?: Record<string, Spot[]> }
export interface Place { flip?: boolean }

async function picture(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

// Drawn pieces from public/scenes/<folder>, built by art/scenes
export class Art {
  constructor(private readonly pieces: Record<string, PieceInfo>, private readonly sheets: Record<string, HTMLImageElement>, readonly sky: HTMLImageElement) {}

  info(name: string) {
    const info = this.pieces[name]
    if (!info) throw new Error(`No piece called ${name}`)
    return info
  }

  has = (name: string) => name in this.pieces
  sheet = (name: string) => this.sheets[name]!
  marks = (name: string, mark: string): readonly Spot[] => this.info(name).marks?.[mark] ?? []

  // The foot of the piece lands on x, y
  draw(ctx: Ctx, name: string, x: number, y: number, { flip = false }: Place = {}) {
    const { sheet, at: [sx, sy, width, height], foot } = this.info(name)
    const image = this.sheets[sheet]!
    if (!flip) return ctx.drawImage(image, sx, sy, width, height, Math.round(x) - foot[0], Math.round(y) - foot[1], width, height)
    ctx.save()
    ctx.translate(Math.round(x) + foot[0], Math.round(y) - foot[1])
    ctx.scale(-1, 1)
    ctx.drawImage(image, sx, sy, width, height, 0, 0, width, height)
    ctx.restore()
  }

  // Bends a standing piece, the tip most of all
  bend(ctx: Ctx, name: string, x: number, y: number, tip: number, { flip = false }: Place = {}) {
    const { sheet, at: [sx, sy, width, height], foot } = this.info(name)
    const image = this.sheets[sheet]!
    const push = flip ? -tip : tip
    ctx.save()
    ctx.translate(Math.round(x) + (flip ? foot[0] : -foot[0]), Math.round(y) - foot[1])
    if (flip) ctx.scale(-1, 1)
    let from = 0
    let shift = Math.round(push)
    for (let row = 1; row <= height; row++) {
      const next = row < height ? Math.round(push * (1 - row / height) ** 1.7) : NaN
      if (next === shift) continue
      ctx.drawImage(image, sx, sy + from, width, row - from, shift, from, width, row - from)
      ;[from, shift] = [row, next]
    }
    ctx.restore()
  }

  paintSky(ctx: Ctx, width: number, bottom: number) {
    const { sky } = this
    const top = bottom - sky.height
    if (top > 0) {
      ctx.drawImage(sky, 0, 0, 4, 1, 0, 0, width, top)
    }
    for (let x = 0; x < width; x += 4) ctx.drawImage(sky, x, top)
  }
}

const known = new Map<string, Promise<Art>>()

async function read(folder: string): Promise<Art> {
  const response = await fetch(`/scenes/${folder}/scene.json`)
  if (!response.ok) throw new Error(`Scene ${folder} answered ${response.status}`)
  const pieces = await response.json() as Record<string, PieceInfo>
  const names = [...new Set(Object.values(pieces).map(({ sheet }) => sheet))]
  const [sky, ...sheets] = await Promise.all(['sky', ...names].map((name) => picture(`/scenes/${folder}/${name}.png`)))
  return new Art(pieces, Object.fromEntries(names.map((name, i) => [name, sheets[i]!])), sky!)
}

// One download for the whole visit, tried again after a failure
export function loadArt(folder: string): Promise<Art> {
  const loading = known.get(folder) ?? read(folder).catch((error: unknown) => {
    known.delete(folder)
    throw error
  })
  known.set(folder, loading)
  return loading
}
