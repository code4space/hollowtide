// Usage: node art/scenes/stair/build.ts
import { saveSheets } from '../title/sheet.ts'
import { skyStrip } from '../title/sky.ts'
import { STONE } from './palette.ts'
import { ROOTS, THINGS } from './things.ts'
import { SHINE, WALLS } from './wall.ts'
import { WELLS } from './well.ts'

skyStrip('stair/sky', STONE.slice(0, 3), 150)
saveSheets('stair', { 'wall-wide': [WALLS.wide], 'wall-tall': [WALLS.tall], 'shine-wide': SHINE.wide, 'shine-tall': SHINE.tall, 'well-wide': WELLS.slice(0, 1), 'lines-wide': WELLS.slice(1, 2), 'well-tall': WELLS.slice(2, 3), 'lines-tall': WELLS.slice(3), things: THINGS, roots: ROOTS }, 64)
