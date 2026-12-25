import type { IslandNodeView } from '@hollowtide/contracts'

export const node = (id: string, patch: Partial<IslandNodeView> = {}): IslandNodeView => ({
  id, name: `The ${id}`, kind: 'battle', x: 20, y: 30, level: 5, exits: [], cleared: false,
  foes: { count: 2, elements: ['tide'] }, heat: null, bridges: [], bossRule: null, weather: null, firstReward: { draw: 3 }, story: [{ speaker: null, portrait: null, text: `Story of ${id}` }], ...patch,
})
