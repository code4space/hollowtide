import type { BattleView, BossPhase, WeatherId } from '@hollowtide/contracts'
import type { Layer, SceneArt } from '../types'

const WHOLE = { w: 512, h: 400, y: 0, from: 'middle' } as const
const NEAR = { w: 150, h: 288, y: -18, drift: 1.2, before: true } as const
// The ground fades into it, see terrace in art/sleepers/horologgerhead/arena.ts
export const FLOOR = { 1: '#141c42', 2: '#2c3352', 3: '#081330' } as const

// In the order in which they go by, see CLOCK.skies on the server
export const SKIES: readonly WeatherId[] = ['springTide', 'kilnHeat', 'thunderhead', 'overgrowth', 'longDusk']
const skyAt = (battle?: BattleView) => Math.max(0, SKIES.indexOf(battle?.weather?.id ?? 'springTide'))

// A front goes over: the old sky leaves on the left and dissolves behind itself
function skies(battle?: BattleView): Layer[] {
  const now = skyAt(battle)
  const last = SKIES[(now + SKIES.length - 1) % SKIES.length]!
  return [{ ...WHOLE, picture: SKIES[now]!, drift: 0, className: 'horo-sky-comes' }, { ...WHOLE, picture: last, drift: 0, className: 'horo-sky-goes' }]
}

// Every stroke brings it nearer
const [HANGS, NEARER] = [-108, 7]
function wave(battle?: BattleView): Layer {
  const strokes = battle?.boss?.gauge?.value ?? 0
  return { picture: 'loose', from: 'middle', y: HANGS, w: 512, h: 236, drift: 0.3, className: 'horo-wave', style: { translate: `calc(${strokes * -3} * var(--s)) calc(${strokes * NEARER} * var(--s))` } }
}

// Numbers of the poster, see art/sleepers/horologgerhead/arena.ts
export const SCENE: SceneArt = {
  feet: 196,
  floor: (phase) => FLOOR[phase],
  layers: (phase: BossPhase, battle): Layer[] => [
    ...(phase === 2 ? skies(battle) : [{ ...WHOLE, picture: `sky${phase}`, drift: 0 }]),
    ...(phase === 1 ? [{ picture: 'held', from: 'middle', y: 0, w: 512, h: 152, drift: 0.2 } as const] : []),
    ...(phase === 3 ? [wave(battle)] : []),
    { ...WHOLE, picture: `far${phase}`, drift: 0.4, className: 'boss-far' },
    { ...WHOLE, picture: `ground${phase}`, drift: 1 },
    ...(phase === 1 ? [{ picture: 'drops', from: 'middle', y: 0, w: 512, h: 190, drift: 2, before: true } as const] : []),
    { ...NEAR, picture: phase === 3 ? 'near-left-late' : 'near-left', from: 'left' },
    { ...NEAR, picture: phase === 3 ? 'near-right-late' : 'near-right', from: 'right' },
  ],
}
