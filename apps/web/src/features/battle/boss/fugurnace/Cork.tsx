import { useEffect, useRef } from 'react'
import { luck, mix, range, span, ease } from '../../fx/show/kit'
import { Brush } from '../../fx/show/brush'
import { usePace } from '../../pace'
import { foesOf } from '../figure'
import { pictureFrom } from '../pictures'
import type { PropsOnStage } from '../types'
import { BODY } from './breath'

const FLIES = 1.7
const LANDS = 0.76
const STILL_AT = 0.42
const FAR = { cell: 88, frames: 8, columns: 5 }
const CLOSE = { cell: 400, frames: 5, columns: 5 }
const PUFF = { cell: 32, ages: 4, lasts: 0.46, every: 0.012 }
const HOPS = 5
const HOT = ['#fffdf0', '#ffe88a', '#ffc04a', '#ff8a34', '#e4502a'] as const

interface Room { w: number; h: number; x: number; feet: number }
interface Spot { x: number; y: number; near: boolean; spin: number }
interface Leg { from: number; to: number; near: boolean; at: (k: number, room: Room) => readonly [x: number, y: number] }

// Off, all the way round behind everybody, past their noses, and home from above
const LEGS: Leg[] = [
  { from: 0, to: 0.17, near: true, at: (k, { w, x, feet }) => [mix(x, w + 230, ease.in(k)), mix(feet - 90, feet - 250, k)] },
  { from: 0.2, to: 0.62, near: false, at: (k, { w, feet }) => [mix(w + 40, -40, k), feet - 78 - Math.abs(Math.sin(k * Math.PI * HOPS)) * mix(64, 26, k)] },
  { from: 0.67, to: 0.84, near: true, at: (k, { w, h }) => [mix(-230, w + 230, k), h * 0.62 - Math.sin(k * Math.PI) * 36] },
  { from: 0.89, to: 1, near: true, at: (k, { x, feet }) => [mix(x + 70, x, k), mix(-200, feet - 60, ease.in(k))] },
]
const SPINS = { near: 5, far: 26 }

function spotAt(t: number, room: Room): Spot | null {
  const leg = LEGS.find(({ from, to }) => t >= from && t <= to)
  if (!leg) return null
  const [x, y] = leg.at(span(t, leg.from, leg.to), room)
  return { x, y, near: leg.near, spin: t * (leg.near ? SPINS.near : SPINS.far) }
}

type Pictures = Record<'far' | 'close' | 'puff', HTMLImageElement>

function trail(brush: Brush, puff: HTMLImageElement, t: number, near: boolean, room: Room) {
  const newest = Math.floor(t / PUFF.every)
  for (let i = Math.max(0, newest - Math.ceil(PUFF.lasts / FLIES / PUFF.every)); i <= newest; i++) {
    const spot = spotAt(i * PUFF.every, room)
    const age = ((t - i * PUFF.every) * FLIES) / PUFF.lasts
    if (!spot || spot.near !== near || age >= 1) continue
    const reach = near ? 34 : 5
    brush.picture(puff, [Math.floor(age * PUFF.ages) * PUFF.cell, 0, PUFF.cell, PUFF.cell], PUFF.cell, { x: spot.x + (luck(i) - 0.5) * reach, y: spot.y + (luck(i + 9) - 0.5) * reach - age * 10, size: near ? 2 : 1 })
    if (i % 2) brush.rect(spot.x + (luck(i + 3) - 0.5) * reach * 3, spot.y + (luck(i + 5) - 0.4) * reach * 3 + age * 24, near ? 3 : 1, near ? 3 : 1, HOT[1 + (i % 3)]!, 1 - age)
  }
}

function bang(brush: Brush, seconds: number, { x, feet }: Room) {
  const k = span(seconds, 0, 0.5)
  if (k >= 1) return
  brush.wash('#fff6d8', 0.85 * (1 - span(seconds, 0, 0.14)))
  const y = feet - 86
  for (const [late, color, thick] of [[0, HOT[0], 12], [0.12, HOT[2], 8], [0.26, HOT[4], 5]] as const) {
    const own = span(k, late, 1)
    if (own > 0) brush.hoop(x, y, 40 + ease.out(own) * 260, color, Math.max(1, thick * (1 - own)), 1 - own)
  }
  range(34).forEach((i) => {
    const angle = luck(i) * Math.PI * 2
    const far = 50 + ease.out(k) * (90 + luck(i + 4) * 220)
    const [cos, sin, long] = [Math.cos(angle), Math.sin(angle), 6 + luck(i + 8) * 16]
    const [px, py] = [x + cos * far, y + sin * far * 0.8 + k * k * 70]
    brush.stroke([{ x: px, y: py }, { x: px + cos * long, y: py + sin * long }], HOT[i % 4]!, 4, 1, 1 - span(k, 0.6, 1))
  })
}

// Every kiln it comes down on goes off as well
function kilns(brush: Brush, t: number, room: Room) {
  const [, { from, to, at }] = LEGS as [Leg, Leg]
  range(HOPS - 1).forEach((i) => {
    const share = (i + 1) / HOPS
    const k = span(t, mix(from, to, share), mix(from, to, share) + 0.24)
    if (k <= 0 || k >= 1) return
    const [x, y] = at(share, room)
    const tall = Math.sin(k * Math.PI) ** 0.6 * (46 + luck(i) * 30)
    for (const [part, color] of [[1, HOT[4]], [0.72, HOT[3]], [0.46, HOT[1]], [0.24, HOT[0]]] as const) brush.poly([{ x: x - 9 * part, y: y + 16 }, { x: x - 6 * part, y: y + 8 - tall * part * 0.5 }, { x: x + Math.sin(t * 90 + i) * 5, y: y + 8 - tall * part }, { x: x + 7 * part, y: y + 8 - tall * part * 0.45 }, { x: x + 9 * part, y: y + 16 }], color)
    range(9).forEach((n) => brush.rect(x + (luck(n + i * 9) - 0.5) * 80 * k, y - ease.out(k) * (30 + luck(n) * 60) + k * k * 60, 2, 2, HOT[n % 4]!, 1 - k))
  })
}

function landing(brush: Brush, seconds: number, puff: HTMLImageElement, { x, feet }: Room) {
  const k = span(seconds, 0, 0.6)
  brush.hoop(x, feet - 4, 50 + ease.out(k) * 190, HOT[1], Math.max(1, 6 * (1 - k)), 1 - k, 0.24)
  range(16).forEach((i) => {
    const side = i % 2 ? 1 : -1
    const far = 60 + ease.out(k) * (30 + luck(i) * 110)
    if (k < 1) brush.picture(puff, [Math.min(3, Math.floor(k * 4)) * PUFF.cell, 0, PUFF.cell, PUFF.cell], PUFF.cell, { x: x + side * far, y: feet - 8 - luck(i + 5) * 26 * k, size: 2 })
    const up = Math.sin(Math.min(1, k * 1.1) * Math.PI) * (30 + luck(i + 2) * 70)
    brush.rect(x + side * far * 1.1, feet - up, 3, 3, HOT[i % 4]!, 1 - span(k, 0.8, 1))
  })
}

// It goes off like one, all the way round the lagoon
export function Cork({ battle, places, scale, still, lands }: PropsOnStage & { lands: boolean }) {
  const pace = usePace()
  const back = useRef<HTMLCanvasElement>(null)
  const front = useRef<HTMLCanvasElement>(null)
  const lead = foesOf(battle)[0]!
  const { x, feet } = places[lead.id]!
  const body = BODY[battle.boss?.phase ?? 1]
  useEffect(() => {
    if (typeof CanvasRenderingContext2D === 'undefined') return
    const layers = [back.current!, front.current!].map((canvas) => {
      const { width, height } = canvas.getBoundingClientRect()
      Object.assign(canvas, { width: Math.ceil(width / scale), height: Math.ceil(height / scale) })
      return canvas.getContext('2d')
    })
    const [far, near] = layers
    if (!far || !near) return
    const room: Room = { w: near.canvas.width, h: near.canvas.height, x: x / scale, feet: feet / scale }
    let [live, asked] = [true, 0]
    const draw = ({ far: small, close, puff }: Pictures, seconds: number) => {
      const brushes = [far, near].map((context) => { context.clearRect(0, 0, room.w, room.h); return new Brush(context, room.w, room.h) }) as [Brush, Brush]
      if (lands) return landing(brushes[1], seconds, puff, room)
      const t = Math.min(1, seconds / FLIES)
      bang(brushes[1], still ? 1 : seconds, room)
      kilns(brushes[0], t, room)
      brushes.forEach((brush, i) => {
        trail(brush, puff, t, i === 1, room)
        const spot = spotAt(t, room)
        if (!spot || spot.near !== (i === 1)) return
        const { cell, frames, columns } = spot.near ? CLOSE : FAR
        const frame = spot.near ? Math.floor(spot.spin * 4) % frames : Math.min(frames - 1, Math.floor(span(t, 0.2, 0.62) * 3.99) * 2 + (Math.floor(spot.spin) % 2))
        brush.picture(spot.near ? close : small, [(frame % columns) * cell, Math.floor(frame / columns) * cell, cell, cell], cell, spot)
      })
    }
    const url = (name: string) => pictureFrom(`/sleepers/fugurnace/${name}.png`)
    void Promise.all([url(`${body}-far`), url(`${body}-close`), url('puff-hot')]).then(([small, close, puff]) => {
      const pictures = { far: small, close, puff }
      if (!live) return
      if (still) return draw(pictures, lands ? LANDS : STILL_AT * FLIES)
      const began = performance.now()
      const tick = (now: number) => {
        draw(pictures, (Math.max(0, now - began) / 1000) * pace)
        asked = requestAnimationFrame(tick)
      }
      asked = requestAnimationFrame(tick)
    }).catch(() => undefined)
    return () => {
      live = false
      cancelAnimationFrame(asked)
    }
  }, [body, feet, lands, pace, scale, still, x])
  return (
    <>
      <canvas ref={back} className="furnace-sky" />
      <canvas ref={front} className="furnace-sky" data-near />
    </>
  )
}
