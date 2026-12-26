import type { BossPhase } from '@hollowtide/contracts'
import type { Layer, SceneArt } from '../types'

const WHOLE = { w: 512, h: 400, y: 0, from: 'middle' } as const
const NEAR = { w: 150, h: 360, y: -18, drift: 3, before: true } as const
const SKY = { 1: '#050818', 2: '#150a38', 3: '#03040d' } as const
const FLOOR = { 1: '#040713', 2: '#170a3c', 3: '#04050e' } as const
// The other lake, the one it hangs from
const CEILING = 60

// Only a dream has them
const SHEEP = [1, 2, 3].map((n): Layer => ({ picture: 'sheep', from: 'lead', x: -330 - n, y: 128, w: 14, h: 10, drift: 0.4, className: `lull-sheep lull-sheep-${n}` }))

// Numbers of the pictures, see art/sleepers/axolullaby/arena.ts
export const SCENE: SceneArt = {
  feet: 196,
  floor: (phase) => FLOOR[phase],
  sky: (phase) => SKY[phase],
  layers: (phase: BossPhase): Layer[] => [
    { ...WHOLE, picture: `sky${phase}`, drift: 0 },
    phase === 2 ? { ...WHOLE, y: -CEILING, h: WHOLE.h + CEILING, picture: 'far2', drift: 0.4, className: 'lull-far-2' } : { ...WHOLE, picture: `far${phase}`, drift: 0.4 },
    ...(phase === 1 ? [{ picture: 'mobile', from: 'lead', x: -92, y: -4, w: 172, h: 92, drift: 0.6, className: 'lull-mobile' } as const] : []),
    ...(phase === 2 ? SHEEP : []),
    { ...WHOLE, picture: `lake${phase}`, drift: 1 },
    { ...NEAR, picture: `near-left${phase}`, from: 'left', className: 'lull-near-left' },
    { ...NEAR, picture: `near-right${phase}`, from: 'right', className: 'lull-near-right' },
  ],
}
