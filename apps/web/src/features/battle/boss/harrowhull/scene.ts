import type { BossPhase } from '@hollowtide/contracts'
import type { Layer, SceneArt } from '../types'

const WHOLE = { w: 512, h: 400, y: 0, from: 'middle' } as const
const NEAR = { w: 150, h: 288, y: -18, drift: 3, before: true } as const

const FLOOR = { 1: '#2a2748', 2: '#1d2a40', 3: '#0f3a4a' } as const
const wet = (phase: BossPhase) => (phase === 3 ? '-wet' : '')

// Numbers of the poster, see art/sleepers/harrowhull/arena.ts
export const SCENE: SceneArt = {
  feet: 196,
  floor: (phase) => FLOOR[phase],
  layers: (phase): Layer[] => [
    { ...WHOLE, picture: `sky${phase}`, drift: 0 },
    { picture: 'moon', from: 'lead', x: -156, y: -2, w: 176, h: 176, drift: 0.15 },
    { ...WHOLE, picture: `far${phase}`, drift: 0.4, className: 'boss-far' },
    { ...WHOLE, picture: `ground${phase}`, drift: 1 },
    ...(phase === 3 ? [{ picture: 'surge', from: 'middle', y: 122, w: 512, h: 46, drift: 0.7, className: 'harrow-surge' } as const] : []),
    { ...NEAR, picture: `near-left${wet(phase)}`, from: 'left' },
    { ...NEAR, picture: `near-right${wet(phase)}`, from: 'right' },
  ],
}
