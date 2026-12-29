// Usage: node art/scenes/orrery/build.ts
import { saveSheets } from '../title/sheet.ts'
import { skyStrip } from '../title/sky.ts'
import { GALAXY_PIECE, HEAVEN, LONERS, SEA } from './clouds.ts'
import { DOME_PIECE } from './dome.ts'
import { FLOOR_PIECE } from './floor.ts'
import { SKY } from './palette.ts'
import { THINGS } from './things.ts'

skyStrip('orrery/sky', SKY.slice(0, 12), 300)
saveSheets('orrery', {
  dome: [DOME_PIECE], floor: [FLOOR_PIECE], heaven: [HEAVEN], galaxy: [GALAXY_PIECE], clouds: [SEA.far, SEA.mid, SEA.near, ...LONERS], storm: [SEA.midLit, SEA.nearLit], things: THINGS,
}, 64)
