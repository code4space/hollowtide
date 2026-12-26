import type { DeepView, DepthView, RestlessView, SleeperView } from '@hollowtide/contracts'

const depth = (at: 1 | 2 | 3, state: DepthView['state']): DepthView => ({
  depth: at, name: ['Ankle Deep', 'Over Your Head', 'No Bottom'][at - 1]!, level: 10 * at, state, lockedBy: state === 'locked' ? 'Something else first' : null,
  reward: { draw: 5, dust: 60 }, again: { dust: 20 }, brings: [`Title ${at}`], best: state === 'beaten' ? 9 + at : null,
})
export const depths = (beaten: 0 | 1 | 2 | 3, open = true) => ([1, 2, 3] as const).map((at) => depth(at, at <= beaten ? 'beaten' : open && at === beaten + 1 ? 'open' : 'locked'))

export const makeSleeper = (patch: Partial<SleeperView> = {}): SleeperView => ({
  id: 'harrowhull', name: 'Harrowhull', epithet: 'Still Has All Hands', islandId: 'drybell', place: 'Under Drybell Cay', sprite: 'harrowhull', elements: ['tide', 'gloom'], weakTo: ['gale'],
  open: true, opensWith: null, story: [{ speaker: null, portrait: null, text: 'It is standing up.' }],
  phases: [{ name: 'Under the Keel', text: 'An arm marks somebody.' }, { name: '?', text: 'Nobody has come back up to tell.' }],
  notes: [{ text: 'The anchor needs a whole turn.', hint: 'Something hangs over you.' }, { text: null, hint: 'The sea does something at the end.' }],
  depths: depths(0), feats: [{ id: 'dry', name: 'Dry Feet', text: 'Win without anybody falling', done: false, reward: { pearl: 1 } }],
  tries: 0, wins: 0, familiar: { name: null, sprite: null, joined: false }, ...patch,
})
export const settled = makeSleeper({ depths: depths(2), tries: 3, wins: 2, familiar: { name: 'Inkeeper', sprite: 'inkeeper', joined: true } })
export const farOff = makeSleeper({ id: 'tempesteel', name: 'Tempesteel', epithet: 'The Weather, in Person', open: false, opensWith: 'Finish The Vane Stacks', depths: depths(0, false) })
export const restless: RestlessView = { sleeperId: 'harrowhull', depth: 2, twist: { id: 'thinIce', name: 'Thin Ice', text: 'Everybody has one Guard less.' }, reward: { draw: 5 }, done: false, endsAt: '2090-01-01T00:00:00.000Z' }
export const makeDeep = (patch: Partial<DeepView> = {}): DeepView => ({ sleepers: [makeSleeper(), farOff], restless: null, flags: [], flag: null, ...patch })
