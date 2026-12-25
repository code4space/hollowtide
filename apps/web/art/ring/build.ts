// Usage: node art/ring/build.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng, type Canvas } from '../kit/png.ts'
import { saveSheets } from '../scenes/title/sheet.ts'
import { bells, bulbs } from './bell.ts'
import { label, letter, names, plate, quay, shipLamp, sign, ticket } from './board.ts'
import { crowd } from './crowd.ts'
import { skyStrip } from '../scenes/title/sky.ts'
import { spread } from '../scenes/kit/color.ts'
import { decks, gallows, ropes, stands } from './stage.ts'

const OUT = path.join(import.meta.dirname, '../../public/ring')
mkdirSync(OUT, { recursive: true })

// The canvas draws these, next to public/scenes
saveSheets('../ring', { deck: decks, things: [gallows, ropes, ...stands, ...bells, ...bulbs, ...crowd] })

skyStrip('../ring/sky', spread(20, '#070a22', '#0e1136', '#1c1a50', '#33296b', '#5b3a80', '#94508c', '#d57584', '#ffab80'), 190)

const PICTURES: Record<string, () => Canvas> = {
  quay, plate, label, ticket, names,
  'sign-lit': () => sign(true), sign: () => sign(false),
  'lamp-here': () => shipLamp('here'), 'lamp-fight': () => shipLamp('fight'), 'lamp-away': () => shipLamp('away'),
  letter: () => letter(true), 'letter-empty': () => letter(false),
}
for (const [name, draw] of Object.entries(PICTURES)) {
  const png = encodePng(draw())
  writeFileSync(path.join(OUT, `${name}.png`), png)
  console.log(`${name}: ${(png.length / 1024).toFixed(1)} KB`)
}
