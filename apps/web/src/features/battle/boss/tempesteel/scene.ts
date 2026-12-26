import type { BossPhase, UnitView } from '@hollowtide/contracts'
import type { Layer, Point, SceneArt } from '../types'

const WHOLE = { w: 512, h: 400, y: 0, from: 'middle' } as const
const NEAR = { w: 150, h: 288, y: -18, drift: 3, before: true, className: 'tempest-near' } as const
// How far it hangs above its feet
export const UP = { 1: 0, 2: -12, 3: -6 } as const
// Only what keeps it awake keeps it up there
export const isDown = ({ broken, status }: UnitView) => broken || status?.kind === 'sleep'
const FLOOR = { 1: '#1b1c3c', 2: '#0d1630', 3: '#26345f' } as const

// Numbers of the poster, see art/sleepers/tempesteel/arena.ts
export const SCENE: SceneArt = {
  feet: 196,
  floor: (phase: BossPhase) => FLOOR[phase],
  layers: (phase): Layer[] => [
    { ...WHOLE, picture: `sky${phase}`, drift: 0 },
    ...(phase === 3 ? [{ picture: 'pupil', from: 'lead', x: -128, y: -28, w: 300, h: 232, drift: 0.15, className: 'tempest-pupil' } as const] : [
      { picture: `coils${phase}`, from: 'left', x: 0, y: 102, w: 1536, h: 54, drift: 0.2, className: 'tempest-coils' } as const,
    ]),
    { ...WHOLE, picture: `far${phase}`, drift: 0.4, className: 'boss-far' },
    { picture: `tallest${phase}`, from: 'lead', x: 0, y: -40, w: 120, h: 268, drift: 0.8 },
    { ...WHOLE, h: 560, picture: `ground${phase}`, drift: 1 },
    { ...NEAR, picture: 'near-left', from: 'left' },
    { ...NEAR, picture: 'near-right', from: 'right' },
  ],
}
// Its brow, from its feet, and lower while it pulls
const BROWS = { 1: [-40, -97], 2: [-43, -98], 3: [-13, -94] } as const
const BOWED = 14
export const browOf = (phase: BossPhase, raised = false): Point => [BROWS[phase][0], BROWS[phase][1] + (raised ? BOWED : 0)]
