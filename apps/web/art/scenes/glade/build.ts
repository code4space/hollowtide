// Usage: node art/scenes/glade/build.ts
import { saveSheets } from '../title/sheet.ts'
import { drawBelt } from './belt.ts'
import { BEYOND } from './far.ts'
import { GRASS } from './grass.ts'
import { GROUND } from './ground.ts'
import { SKY } from './palette.ts'
import { PROPS } from './props.ts'
import { skyStrip } from '../title/sky.ts'
import { TREE } from './tree.ts'

skyStrip('glade/sky', SKY, 150)
saveSheets('glade', { far: BEYOND, ground: GROUND, tree: TREE, things: [...GRASS, ...PROPS] })
drawBelt()
