import { DESK } from './desk.ts'
import { GROUNDS } from './ground/index.ts'
import { ISLES } from './isles.ts'
import type { Pieces } from './kit.ts'
import { LANDMARKS } from './places/index.ts'
import { MARKS } from './marks.ts'
import { PAPER } from './paper.ts'
import { SIGNS } from './signs.ts'
import { WAVES } from './wave.ts'

export const PIECES: Pieces = { ...PAPER, ...WAVES, ...ISLES, ...MARKS, ...DESK, ...GROUNDS, ...LANDMARKS, ...SIGNS }
