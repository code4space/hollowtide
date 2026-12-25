// Usage: node art/scenes/title/build.ts
import { ferry, sailboat } from './boats.ts'
import { farPieces, MOON, waterTile } from './far.ts'
import { drifterPieces, lantern } from './figures.ts'
import { jetty, pole } from './jetty.ts'
import { DAWN, DUSK } from './palette.ts'
import { boxes, pier } from './pier.ts'
import { saveSheets } from './sheet.ts'
import { skyStrip } from './sky.ts'
import { saveWaiting } from './waiting.ts'
import { heldWave } from './wave.ts'

skyStrip('title/sky', DUSK.sky, 230)
saveSheets('title', {
  far: [...farPieces(DUSK), MOON],
  wave: [heldWave(DUSK)],
  water: [waterTile(DUSK)],
  near: [jetty(DUSK), pole(DUSK), ...drifterPieces(DUSK), lantern(DUSK), sailboat(DUSK)],
})

skyStrip('title/dawn/sky', DAWN.sky, 200)
saveSheets('title/dawn', {
  far: [...farPieces(DAWN)],
  wave: [heldWave(DAWN)],
  water: [waterTile(DAWN)],
  near: [pier(DAWN), boxes(DAWN), pole(DAWN), lantern(DAWN), ferry(DAWN)],
})

saveWaiting(DUSK)
