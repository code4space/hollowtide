// Usage: node art/icons/build.ts [sets]
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng } from '../kit/png.ts'
import { render, SETS } from './sets/index.ts'

const OUT = path.join(import.meta.dirname, '../../public/icons')
const wanted = process.argv.slice(2)

let count = 0
for (const [set, icons] of Object.entries(SETS)) {
  if (wanted.length && !wanted.includes(set)) continue
  // Brand files sit at the top
  const folder = set === 'brand' ? OUT : path.join(OUT, set)
  mkdirSync(folder, { recursive: true })
  for (const [name, draw] of Object.entries(icons)) {
    writeFileSync(path.join(folder, `${name}.png`), encodePng(render(draw)))
    count++
  }
}
console.log(`Built ${count} icons`)
