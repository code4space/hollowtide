// Usage: node art/scenes/glade/build.ts
import { saveSheets } from '../title/sheet.ts'
import { drawBelt } from './belt.ts'
import { drawBoards } from './boards.ts'
import { drawCrests } from './crests.ts'
import { BEYOND } from './far.ts'
import { GRASS } from './grass.ts'
import { GROUND } from './ground.ts'
import { SKY } from './palette.ts'
import { drawPapers } from './papers.ts'
import { PROPS } from './props.ts'
import { drawSeal } from './seal.ts'
import { drawSigns } from './signs.ts'
import { skyStrip } from '../title/sky.ts'
import { TREE } from './tree.ts'
import { drawWindow } from './window.ts'

skyStrip('glade/sky', SKY, 150)
saveSheets('glade', { far: BEYOND, ground: GROUND, tree: TREE, things: [...GRASS, ...PROPS] })
for (const draw of [drawBelt, drawWindow, drawSeal, drawBoards, drawPapers, drawSigns, drawCrests]) draw()
