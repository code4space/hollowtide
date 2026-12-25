// Usage: node art/chart/build.ts [name starts], writes public/chart and the size table
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import path from 'node:path'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { CREATURES } from '../creatures/index.ts'
import { encodePng, type Canvas } from '../kit/png.ts'
import { renderCrew } from './crew.ts'
import { PIECES } from './pieces.ts'

const OUT = path.join(import.meta.dirname, '../../public/chart')
const CREW = 'crew/'
const save = (name: string, image: Canvas) => {
  const target = path.join(OUT, `${name}.png`)
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, encodePng(image))
}

const all = [...Object.keys(PIECES), ...CREATURES.map(({ id }) => `${CREW}${id}`)]
if (isMainThread) {
  const wanted = process.argv.slice(2)
  const names = all.filter((name) => !wanted.length || wanted.some((word) => name.startsWith(word)))
  const lanes = Math.min(names.length, 4, availableParallelism())
  const sizes: Record<string, [number, number]> = {}
  await Promise.all(Array.from({ length: lanes }, (_, lane) => new Promise<void>((done, fail) => {
    new Worker(new URL(import.meta.url), { workerData: names.filter((_name, i) => i % lanes === lane) })
      .on('message', ([name, width, height]: [string, number, number]) => { sizes[name] = [width, height] })
      .on('error', fail).on('exit', () => done())
  })))
  // Sizes the client places things by
  const index = path.join(import.meta.dirname, '../../src/features/adventure/sizes.json')
  const known = wanted.length && existsSync(index) ? (JSON.parse(readFileSync(index, 'utf8')) as typeof sizes) : {}
  const drawn = Object.entries({ ...known, ...sizes }).filter(([name]) => !name.startsWith(CREW)).sort(([a], [b]) => (a < b ? -1 : 1))
  writeFileSync(index, `${JSON.stringify(Object.fromEntries(drawn))}\n`)
  console.log(`Built ${names.length} chart pieces`)
} else {
  for (const name of workerData as string[]) {
    const image = name.startsWith(CREW) ? renderCrew(CREATURES.find(({ id }) => name === `${CREW}${id}`)!) : PIECES[name]!()
    save(name, image)
    parentPort!.postMessage([name, image.width, image.height])
  }
}
