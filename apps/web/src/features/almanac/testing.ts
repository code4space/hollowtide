import type { AlmanacBranch, AlmanacEntry, AlmanacPage, AlmanacView } from '@hollowtide/contracts'
import { species } from '../../test/fixtures'

export const entry = (id: number, patch: Partial<AlmanacEntry> = {}): AlmanacEntry => ({
  id, chapter: 'ember', family: 2201, state: 'unknown', species: null, knowledge: 0, epithet: null, rumour: `Rumour ${id}`, source: 'wild', ...patch,
})
export const known = (id: number, name: string, patch: Partial<AlmanacEntry> = {}) =>
  entry(id, { state: 'befriended', knowledge: 2, epithet: `Epithet ${id}`, species: { ...species, id, name }, ...patch })

export const makeView = (patch: Partial<AlmanacView> = {}): AlmanacView => ({
  befriended: 11, met: 12, total: 70,
  entries: [
    known(2101, 'Brinepup', { chapter: 'tide', family: 2101 }),
    known(2201, 'Cinderkid', { knowledge: 4 }),
    known(2202, 'Slagbuck', { state: 'met', knowledge: 1 }),
    entry(2203),
    entry(2207, { source: 'branch' }),
    entry(3101, { chapter: 'warden', family: 3101 }),
  ],
  milestones: [{ at: 10, reward: { draw: 3, dust: 40 }, state: 'ready' }, { at: 25, reward: { draw: 5 }, state: 'active' }],
  ...patch,
})

export const branch = (id: number, from: number | null, patch: Partial<AlmanacBranch> = {}): AlmanacBranch =>
  ({ id, from, state: 'unknown', species: null, whisper: null, current: false, ...patch })

export const makePage = (of: AlmanacEntry, patch: Partial<AlmanacPage> = {}): AlmanacPage => ({
  entry: of, size: null, diet: null, habitat: null, origin: null, nature: null, gift: null, growth: null, note: null, secrets: [],
  skills: null, ultimate: null, trait: null, passive: null, family: [branch(of.id, null, { current: true })], creatureId: null, bondPage: null,
  knowledge: { level: of.knowledge, name: 'Unknown', next: { name: 'Sighted', needs: [{ text: 'Meet it', progress: 0, target: 1 }] } },
  previous: null, following: null, found: null, mastery: null, ...patch,
})
