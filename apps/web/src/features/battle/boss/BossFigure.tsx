import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../../../lib/motion'
import { pictureFrom } from './pictures'
import type { Eyes, Overlay, OverlayNow, Point, Pose, SheetFacts } from './types'

interface Props {
  url: string
  // The part in front of a held friend
  frontUrl?: string
  facts: SheetFacts
  pose: Pose
  // Restarts with every new key
  poseKey: string
  eyes?: Eyes
  slit?: Point
  // Where it looks, -1 to 1 both ways
  gaze?: Point
  blinks?: boolean
  overlay?: Overlay
  overlayState?: string
  pace: number
}

const TICK = 80
const BLINK = { ms: 150, least: 2600, most: 7400 }
const nextBlink = () => BLINK.least + Math.random() * (BLINK.most - BLINK.least)

function drawPupils(context: CanvasRenderingContext2D, eyes: Eyes, spots: Point[], [halfW, halfH]: Point, [gx, gy]: Point) {
  for (const [ex, ey] of spots) {
    const [left, top] = [Math.round(ex + gx * eyes.roam - halfW), Math.round(ey + gy * eyes.roam * 0.6 - halfH)]
    const [w, h] = [Math.round(halfW * 2), Math.round(halfH * 2)]
    const area = context.getImageData(left, top, w, h)
    const { data } = area
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(eyes.color.slice(at, at + 2), 16))
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const [across, down] = [(x + 0.5) / w * 2 - 1, (y + 0.5) / h * 2 - 1]
      if (Math.abs(across) ** 1.7 + Math.abs(down) ** 1.7 > 1) continue
      const i = (y * w + x) * 4
      // Lids and lashes stay in front
      if (!data[i + 3] || !eyes.isLit(data[i]!, data[i + 1]!, data[i + 2]!)) continue
      data[i] = r!
      data[i + 1] = g!
      data[i + 2] = b!
    }
    context.putImageData(area, left, top)
  }
}

// One giant on a canvas of its own, a few pictures a second
export function BossFigure({ url, frontUrl, facts, pose, poseKey, eyes, slit, gaze = [0, 0], blinks, overlay, overlayState = '', pace }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const front = useRef<HTMLCanvasElement>(null)
  const now = useRef({ gaze, eyes, slit, overlay, overlayState, pace })
  useEffect(() => { now.current = { gaze, eyes, slit, overlay, overlayState, pace } })
  const seen = useRef<Point>(gaze)
  // Outlives every pose
  const mood = useRef<OverlayNow>({ state: overlayState, before: null, ms: Infinity })

  useEffect(() => {
    const context = typeof CanvasRenderingContext2D === 'undefined' ? null : canvas.current?.getContext('2d', { willReadFrequently: true })
    if (!context) return
    const still = prefersReducedMotion()
    const order = Object.keys(facts.frames)
    let live = true
    let timer = 0
    let drawn = ''
    let elapsed = 0
    let toBlink = nextBlink()

    const cut = (image: HTMLImageElement, target: CanvasRenderingContext2D, index: number) => {
      target.clearRect(0, 0, facts.width, facts.height)
      target.drawImage(image, (index % facts.columns) * facts.width, Math.floor(index / facts.columns) * facts.height, facts.width, facts.height, 0, 0, facts.width, facts.height)
    }
    const stepNow = () => {
      const at = Math.floor(elapsed / pose.ms)
      return still ? (pose.once ? pose.steps.at(-1)! : pose.steps[0]!) : pose.steps[pose.once ? Math.min(at, pose.steps.length - 1) : at % pose.steps.length]!
    }
    const draw = (image: HTMLImageElement, over: HTMLImageElement | null) => {
      const { gaze: [gx, gy], eyes: own, slit: size, overlay: laid, overlayState: state } = now.current
      if (state !== mood.current.state) mood.current = { state, before: mood.current.state, ms: still ? Infinity : 0 }
      const [sx, sy] = seen.current
      const near = (from: number, to: number) => (still || Math.abs(to - from) < 0.12 ? to : from + (to - from) * 0.34)
      seen.current = [near(sx, gx), near(sy, gy)]
      const closed = blinks && toBlink < BLINK.ms && facts.frames.blink
      const name = closed ? 'blink' : stepNow()
      const key = `${name} ${seen.current.map((way) => Math.round(way * (own?.roam ?? 0))).join()} ${laid?.step(mood.current) ?? ''}`
      if (key === drawn) return
      drawn = key
      cut(image, context, order.indexOf(name))
      laid?.draw(context, facts.frames[name] ?? {}, mood.current)
      const spots = Object.entries(facts.frames[name] ?? {}).filter(([spot]) => spot.startsWith('eye')).map(([, at]) => at)
      if (own && size) drawPupils(context, own, spots, size, seen.current)
      const cover = front.current?.getContext('2d')
      if (cover && over) {
        if (facts.front.includes(name)) cut(over, cover, facts.front.indexOf(name))
        else cover.clearRect(0, 0, facts.width, facts.height)
      }
    }
    void Promise.all([pictureFrom(url), frontUrl ? pictureFrom(frontUrl).catch(() => null) : null]).then(([image, over]) => {
      if (!live) return
      draw(image, over)
      timer = window.setInterval(() => {
        const passed = TICK * now.current.pace
        elapsed += passed
        toBlink -= passed
        mood.current.ms += passed
        if (toBlink < 0) toBlink = nextBlink()
        draw(image, over)
      }, TICK)
    }).catch(() => undefined)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [url, frontUrl, facts, pose, poseKey, blinks])

  const size = { width: facts.width, height: facts.height }
  return (
    <>
      <canvas ref={canvas} className="boss-canvas" {...size} />
      {frontUrl && <canvas ref={front} className="boss-canvas" data-front {...size} />}
    </>
  )
}
