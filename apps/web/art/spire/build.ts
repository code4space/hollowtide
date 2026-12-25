// Usage: node art/spire/build.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { encodePng } from '../kit/png.ts'
import { limitPalette } from '../scenes/kit/color.ts'
import type { Layer } from '../scenes/kit/layer.ts'
import { foot, swell } from './foot.ts'
import { drawRoom, ROOMS } from './rooms/index.ts'
import { FIRE, fire, GHOST } from './fire.ts'
import { beacon, BEACONS, boonLantern, LANTERNS, smallLantern, TINTS } from './lanterns.ts'
import { ceiling, moth, slab, stairs, walls, ZONES } from './shell.ts'
import { deepSky, panorama } from './sky.ts'
import { SHADES } from './shades.ts'
import { creeper, groove, tablet } from './tablet.ts'
import { bracket, drawTrim, flyer, HAZE, mist, TRIMS } from './trims.ts'
import { treasure, vault } from './vault.ts'

const OUT = path.join(import.meta.dirname, '../../public/spire')
mkdirSync(OUT, { recursive: true })

let total = 0
function save(name: string, image: Layer, colors = 256) {
  limitPalette(image, colors)
  const png = encodePng(image)
  writeFileSync(path.join(OUT, `${name}.png`), png)
  total += png.length
  console.log(`${name}: ${image.width} by ${image.height}, ${(png.length / 1024).toFixed(1)} KB`)
}

save('sky', panorama(), 112)
save('stars', deepSky())
save('foot', foot(), 96)
save('swell', swell())
for (const zone of ZONES) {
  save(`wall-${zone}`, walls(zone))
  save(`slab-${zone}`, slab(zone))
}
save('fire', fire(FIRE))
save('ghost', fire(GHOST))
save('vault', vault(), 32)
save('chest-shut', treasure(false))
save('chest-open', treasure(true))
save('moth', moth())
save('gull', flyer())
for (const name of ROOMS) {
  save(`${name}-lit`, drawRoom(name, true), 64)
  save(`${name}-dark`, drawRoom(name, false), 32)
}
for (const height of [42, 66, 84]) for (const lit of [true, false]) save(`stairs-${height}-${lit ? 'lit' : 'dark'}`, stairs(height, lit), 15)
for (const lit of [true, false]) save(`ceiling-${lit ? 'lit' : 'dark'}`, ceiling(lit))
for (const lit of [true, false]) save(`lamp-${lit ? 'lit' : 'dark'}`, bracket(lit))
for (const name of TRIMS) save(name, drawTrim(name))
for (const name of LANTERNS) save(`boon-${name}`, boonLantern(name))
save('boon-unknown', boonLantern('unknown'))
for (const tint of TINTS) save(`light-${tint}`, smallLantern(tint))
for (const kind of BEACONS) save(`beacon-${kind}`, beacon(kind))
for (const [name, draw] of SHADES) save(name, draw())
save('tablet', tablet(), 32)
save('creeper', creeper(), 24)
save('groove', groove())
save('mist-day', mist('drift', 66, 22, HAZE.day))
save('mist-late', mist('veil', 74, 20, HAZE.late))
console.log(`Total ${(total / 1024).toFixed(1)} KB`)
