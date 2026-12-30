// Usage: node art/sleepers/build.ts [ids, id/giant, id/faces, id/figure or id/pictures] [--lanes=3]
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { pencil } from '../book/kin.ts'
import { Canvas, encodePng } from '../kit/png.ts'
import { limitPalette } from '../scenes/kit/color.ts'
import { COLUMNS, showFace, showFigure, showFrame, type Giant, type SheetFacts, type Shown } from './giant.ts'
import { SLEEPERS } from './index.ts'

const ROOT = path.join(import.meta.dirname, '../..')
interface Job { sleeper: number; giant?: number; frame?: string; face?: number; size?: number }

function work({ sleeper, giant, frame, face, size }: Job): Shown {
  const { giants, faces } = SLEEPERS[sleeper]!
  if (giant !== undefined) return showFrame(giants[giant]!, frame!)
  const wanted = faces[face!]!
  return { image: showFace(size === 144 ? { ...wanted, ...wanted.portrait } : wanted, size!), front: null, spots: {} }
}
const revive = (image: Canvas | null) => {
  if (!image) return null
  const canvas = new Canvas(image.width, image.height)
  canvas.data.set(image.data)
  return canvas
}

async function spread(jobs: Job[], lanes: number): Promise<Shown[]> {
  const results: Shown[] = []
  let next = 0
  await Promise.all(Array.from({ length: Math.min(lanes, jobs.length) }, () => new Promise<void>((done, fail) => {
    const worker = new Worker(new URL(import.meta.url))
    const send = () => {
      const index = next++
      if (index < jobs.length) worker.postMessage([index, jobs[index]])
      else void worker.terminate().then(() => done())
    }
    worker.on('error', fail).on('message', ([index, { image, front, spots }]: [number, Shown]) => {
      results[index] = { image: revive(image)!, front: revive(front), spots }
      send()
    })
    send()
  })))
  return results
}

const save = (file: string, image: Canvas, colours = 250) => {
  limitPalette(image, colours)
  mkdirSync(path.dirname(file), { recursive: true })
  const png = encodePng(image)
  writeFileSync(file, png)
  console.log(`${path.relative(ROOT, file)}: ${image.width} by ${image.height}, ${(png.length / 1024).toFixed(0)} KB`)
}
const sheetOf = ({ width, height }: Giant, images: Canvas[]) => {
  const sheet = new Canvas(width * Math.min(COLUMNS, images.length), height * Math.ceil(images.length / COLUMNS))
  images.forEach((image, i) => sheet.paste(image, (i % COLUMNS) * width, Math.floor(i / COLUMNS) * height))
  return sheet
}

async function main() {
  const words = process.argv.slice(2)
  const wanted = words.filter((word) => !word.startsWith('--'))
  const lanes = Number(words.find((word) => word.startsWith('--lanes='))?.slice(8)) || 3
  const asked = (id: string, giant: string) => !wanted.length || wanted.includes(id) || wanted.includes(`${id}/${giant}`)
  for (const [sleeper, { id, giants, faces, pictures }] of SLEEPERS.entries()) {
    const facts = path.join(ROOT, `src/features/battle/boss/${id}/sheets.json`)
    const known = (existsSync(facts) ? JSON.parse(readFileSync(facts, 'utf8')) : {}) as Record<string, SheetFacts>
    for (const [index, giant] of giants.entries()) {
      if (!asked(id, giant.name)) continue
      const names = Object.keys(giant.frames)
      const shown = await spread(names.map((frame) => ({ sleeper, giant: index, frame })), lanes)
      save(path.join(ROOT, `public/sleepers/${id}/${giant.name}.png`), sheetOf(giant, shown.map(({ image }) => image)))
      const front = names.filter((_, i) => shown[i]!.front)
      if (front.length) save(path.join(ROOT, `public/sleepers/${id}/${giant.name}-front.png`), sheetOf(giant, shown.flatMap((frame) => frame.front ?? [])))
      const { width, height, centerX, baseline } = giant
      known[giant.name] = { width, height, centerX, baseline, columns: COLUMNS, frames: Object.fromEntries(names.map((name, i) => [name, shown[i]!.spots])), front }
      mkdirSync(path.dirname(facts), { recursive: true })
      writeFileSync(facts, `${JSON.stringify(known)}\n`)
    }
    if (asked(id, 'pictures')) for (const [name, draw] of Object.entries(pictures)) save(path.join(ROOT, `public/sleepers/${id}/${name}.png`), draw(), 96)
    if (asked(id, 'figure')) {
      const [[lead], [face]] = [giants, faces]
      const figure = path.join(ROOT, `public/creatures/${face!.sprite}/figure.png`)
      save(figure, showFigure(lead!, face!), 96)
      save(path.join(ROOT, `public/book/pencil/${face!.sprite}.png`), pencil(figure))
    }
    if (!asked(id, 'faces')) continue
    const jobs = faces.flatMap((_, face) => [144, 48].map((size): Job => ({ sleeper, face, size })))
    const shown = await spread(jobs, lanes)
    jobs.forEach(({ face, size }, i) => save(path.join(ROOT, `public/creatures/${faces[face!]!.sprite}/${size === 144 ? 'portrait' : 'icon'}.png`), shown[i]!.image))
  }
}

if (isMainThread) await main()
else parentPort!.on('message', ([index, job]: [number, Job]) => parentPort!.postMessage([index, work(job)]))
