import type { Look } from '@hollowtide/contracts'
import { habitOf } from '../features/hub/crew/habits'
import { CELL, columnOf, F, isLife, standIn } from './frames'

export type Dress = Partial<Pick<Look, 'skin' | 'accessory'>>
type Picture = HTMLImageElement | null
type Ctx = CanvasRenderingContext2D

const urlOf = (form: string, part: '' | 'skin/' | 'wear/', name: 'sheet' | 'life') => `/creatures/${form}/${part}${name}.png`

// Null when there is no such picture
async function open(url: string): Promise<Picture> {
  const image = new Image()
  if (typeof image.decode !== 'function') return null
  image.src = url
  try {
    await image.decode()
    return image
  } catch {
    return null
  }
}

const HOVER = 5
const SOLID = 100

// Where the body ends in the first frame
function measure(image: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = CELL
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return { top: 0, low: CELL - 1 }
  ctx.drawImage(image, 0, 0, CELL, CELL, 0, 0, CELL, CELL)
  const { data } = ctx.getImageData(0, 0, CELL, CELL)
  const rows = Array.from({ length: CELL }, (_, y) => y).filter((y) => Array.from({ length: CELL }, (_, x) => data[(y * CELL + x) * 4 + 3]!).some((alpha) => alpha > SOLID))
  return { top: rows[0] ?? 0, low: rows.at(-1) ?? CELL - 1 }
}

// All pictures of one creature in one dress
export class Sheets {
  ready = false
  // Every picture that was asked for has come
  complete = false
  // Row of the frame that stands on the ground
  feet = CELL - 6
  height = 72
  private sheet: Picture = null
  private life: Picture = null
  private worn: { sheet: Picture; life: Picture } = { sheet: null, life: null }
  readonly loaded: Promise<this>

  constructor(readonly form: string, dress: Dress) {
    this.loaded = this.load(dress).then(() => this)
  }

  private async load({ skin, accessory }: Dress) {
    // Nobody waits for a skin that may be missing
    const [painted, plain, worn] = await Promise.all([
      skin ? open(urlOf(this.form, 'skin/', 'sheet')) : null, open(urlOf(this.form, '', 'sheet')), accessory ? open(urlOf(this.form, 'wear/', 'sheet')) : null,
    ])
    const sheet = painted ?? plain
    if (!sheet) return
    this.sheet = sheet
    this.worn.sheet = worn
    const { top, low } = measure(sheet)
    this.feet = low + 1 + (habitOf(this.form).gait === 'glide' ? HOVER : 0)
    this.height = low + 1 - top
    this.ready = true
    const [life, wornLife] = await Promise.all([open(urlOf(this.form, painted ? 'skin/' : '', 'life')), worn ? open(urlOf(this.form, 'wear/', 'life')) : null])
    // Better an older pose than a lost hat
    if (worn && !wornLife) return
    this.worn.life = wornLife
    this.life = life
    this.complete = Boolean(life && (painted || !skin) && (worn || !accessory))
  }

  get lively() {
    return this.life !== null
  }

  // The frame in its cell, upper left at x and y
  paint(ctx: Ctx, wanted: number, back: boolean, x: number, y: number) {
    const frame = this.life ? wanted : standIn(wanted)
    const [picture, layer] = isLife(frame) ? [this.life, this.worn.life] : [this.sheet, this.worn.sheet]
    const put = (image: Picture) => image && ctx.drawImage(image, columnOf(frame) * CELL, back ? CELL : 0, CELL, CELL, x, y, CELL, CELL)
    put(picture)
    put(layer)
  }

  // Both sheets side by side, for scenes that recolour them
  strip(columns = F.moveHigh + 1): HTMLCanvasElement {
    const canvas = document.createElement('canvas')
    canvas.width = columns * CELL
    canvas.height = CELL * 2
    const ctx = canvas.getContext('2d')
    for (let frame = 0; ctx && frame < columns; frame++) for (const back of [false, true]) this.paint(ctx, frame, back, frame * CELL, back ? CELL : 0)
    return canvas
  }
}

interface Loan { sheets: Sheets; users: number }
const shelf = new Map<string, Loan>()
// Kept for the next screen
const SPARE = 14

const keyOf = (form: string, { skin, accessory }: Dress) => `${form}${skin ? '+skin' : ''}${accessory ? '+wear' : ''}`

function tidy() {
  const spare = [...shelf].filter(([, { users }]) => users === 0)
  for (const [key] of spare.slice(0, Math.max(0, spare.length - SPARE))) shelf.delete(key)
}

// Give it back when the creature leaves the page
export function borrow(form: string, dress: Dress = {}): { sheets: Sheets; giveBack: () => void } {
  const key = keyOf(form, dress)
  const known = shelf.get(key)
  const loan = known ?? { sheets: new Sheets(form, dress), users: 0 }
  // The latest stands last
  shelf.delete(key)
  shelf.set(key, loan)
  loan.users++
  // Whatever is missing is asked for again next time
  if (!known) void loan.sheets.loaded.then(({ complete }) => { if (!complete && shelf.get(key) === loan) shelf.delete(key) })
  let out = true
  return {
    sheets: loan.sheets,
    giveBack: () => {
      if (!out) return
      out = false
      loan.users--
      tidy()
    },
  }
}
export const shelfState = () => ({ kept: shelf.size, used: [...shelf.values()].filter(({ users }) => users > 0).length })
