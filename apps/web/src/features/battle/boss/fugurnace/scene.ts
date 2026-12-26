import type { BossPhase } from '@hollowtide/contracts'
import type { Layer, SceneArt } from '../types'

const WHOLE = { w: 512, h: 400, y: 0, from: 'middle' } as const
const NEAR = { w: 150, h: 368, y: 2, drift: 3, before: true } as const
const FLOOR = { 1: '#1d1638', 2: '#1c0b26', 3: '#2b0d22' } as const

// Bubbles that were blown and never sold
const FLOATS: Layer[] = [
  { picture: 'float2', from: 'lead', x: -168, y: 12, w: 42, h: 48, drift: 0.9, className: 'furnace-float' },
  { picture: 'float3', from: 'lead', x: -206, y: 62, w: 30, h: 36, drift: 0.6, className: 'furnace-float' },
  { picture: 'float1', from: 'lead', x: 88, y: -18, w: 60, h: 66, drift: 1.2, className: 'furnace-float' },
  { picture: 'float3', from: 'right', x: 18, y: 84, w: 30, h: 36, drift: 0.6, className: 'furnace-float' },
]

// Numbers of the poster, see art/sleepers/fugurnace/arena.ts
export const SCENE: SceneArt = {
  feet: 196,
  level: true,
  floor: (phase: BossPhase) => FLOOR[phase],
  layers: (phase): Layer[] => [
    { ...WHOLE, picture: `sky${phase}`, y: -240, drift: 0 },
    { picture: `moon${phase}`, from: 'lead', x: -92, y: -10, w: 176, h: 176, drift: 0.15 },
    { ...WHOLE, picture: `far${phase}`, drift: 0.4, className: phase === 1 ? undefined : 'furnace-shimmer' },
    { ...WHOLE, picture: `ground${phase}`, drift: 1 },
    ...(phase === 2 ? FLOATS : []),
    { ...NEAR, picture: `near-left${phase}`, from: 'left', x: -14 },
    { ...NEAR, picture: `near-right${phase}`, from: 'right', x: -46 },
  ],
}
