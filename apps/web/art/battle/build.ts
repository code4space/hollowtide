// Usage: node art/battle/build.ts [names]
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng, type Canvas } from '../kit/png.ts'
import { bodies } from './bodies.ts'
import * as frames from './frames.ts'
import { hex } from '../kit/color.ts'
import { crack, critical, groundRing, pointer, shadow, shell } from './marks.ts'
import { PATTERNS } from './patterns.ts'
import * as weather from './weather.ts'

const ROOT = path.join(import.meta.dirname, '../..')
const OUT = path.join(ROOT, 'public/battle')

const PICTURES: Record<string, () => Canvas> = {
  card: frames.cardPlain, 'card-on': frames.cardOn, 'card-full': frames.cardFull,
  pips: frames.pips, clock: frames.clock, splash: frames.splash,
  'shadow-small': shadow(40), 'shadow-middle': shadow(60), 'shadow-large': shadow(84), crack, critical, shell, pointer,
  'ground-ring': groundRing(hex('#fff0b8'), hex('#f0ae3c')), 'ground-ring-red': groundRing(hex('#ffc2ab'), hex('#f2795c')),
  'rain-near': weather.rain(true), 'rain-far': weather.rain(false), embers: weather.embers, pollen: weather.pollen, stars: weather.stars,
  cloud: weather.cloud, 'cloud-lit': weather.cloudLit, vine: weather.vine, eclipse: weather.eclipse, water: weather.water, swell: weather.swell,
  ...PATTERNS,
}

const wanted = process.argv.slice(2)
mkdirSync(OUT, { recursive: true })
for (const [name, draw] of Object.entries(PICTURES)) {
  if (wanted.length && !wanted.some((word) => name.startsWith(word))) continue
  const image = draw()
  const png = encodePng(image)
  writeFileSync(path.join(OUT, `${name}.png`), png)
  console.log(`${name}: ${image.width} by ${image.height}, ${(png.length / 1024).toFixed(1)} KB`)
}
if (!wanted.length || wanted.includes('bodies')) writeFileSync(path.join(ROOT, 'src/features/battle/stage/bodies.json'), `${JSON.stringify(bodies())}\n`)
