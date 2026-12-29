import type { Balances, CreatureView, MasteryView, SpeciesView } from '@hollowtide/contracts'
import { abilityAt, atStar, briefOf, DOLMENACE, familyAt, greatPath, hiddenPath, makeKin, NYAMINYUT, NYUMBRA, REQUIMOTH, stats, trial } from '../../src/features/roster/testing'

export interface Scene { kin: CreatureView; family: MasteryView; purse: Partial<Balances> }
const inTwoHours = () => new Date(Date.now() + 2.1 * 3_600_000).toISOString()

const cairn = familyAt(7, 1)
const scene = (patch: Partial<CreatureView> = {}, family = cairn, purse: Partial<Balances> = {}): Scene => ({ kin: makeKin({ mastery: briefOf(family), ...patch }), family, purse: { dust: 640, shard: 55, amber: 1, ...purse } })

const nyumbraPath = (stage: 'begun' | 'nearly' | 'ready') => greatPath(stage, {
  speciesId: NYUMBRA.id, species: NYUMBRA, whisper: 'It has asked whether the night is full.',
  trial: trial({ name: 'The Lamp That Went Out', text: 'There is one lamp in the pool, and nobody has lit it. It goes out when you look away.', vow: { id: 'swallowTheDark', name: 'Swallow the dark', text: 'It swallows 5 effects and lets them out again before it wins' }, level: 42, foes: { count: 3, elements: ['gale', 'gloom'] }, passed: stage === 'ready', tries: 3 }),
})

const LAST = { tier: 7, stage: { at: 3, of: 3 } } as const
const lastForm = (name: string, elements: SpeciesView['elements']) => scene({ level: 42, evolutions: [greatPath('ready', { species: { ...DOLMENACE, ...LAST, name, sprite: name.toLowerCase(), elements } })] }, familyAt(20, 6), { amber: 3 })

export const SCENES: Record<string, () => Scene> = {
  bread: () => lastForm('Rotinoo', ['ember', 'stone']),
  chart: () => lastForm('Telescopard', ['lumen', 'gale']),
  young: () => scene(),
  poor: () => scene({}, familyAt(3, 0), { dust: 12, shard: 3 }),
  locked: () => scene({ level: 8, evolutions: [], origin: null, skills: [abilityAt(1), abilityAt(1, { id: 'shadow', name: 'Long Shadow', slot: 'signature', unlocksAt: 12, next: null, upgradeCost: null })] }, familyAt(0, 0)),
  away: () => scene({ awayUntil: inTwoHours() }),
  grown: () => scene({ origin: 'grown' }),
  nearly: () => scene({ level: 36, evolutions: [greatPath('nearly')] }, familyAt(9, 3)),
  passed: () => scene({ level: 36, evolutions: [greatPath('ready')] }, familyAt(11, 5)),
  secret: () => scene({ evolutions: [hiddenPath] }),
  star4: () => { const base = scene({}, cairn, { shard: 130 }); return { ...base, kin: atStar(base.kin, 4) } },
  radiant: () => {
    const base = scene({ species: REQUIMOTH, level: 74, stats: stats(74, 6), evolutions: [], skills: [abilityAt(5), abilityAt(5, { id: 'b', name: 'Dust of Sleep', slot: 'knack' }), abilityAt(5, { id: 'c', name: 'Grey Mass', slot: 'signature' })] }, familyAt(21, 6, 'Mopewing'))
    return { ...base, kin: atStar(base.kin, 5) }
  },
  night: () => scene({ species: NYAMINYUT, level: 42, evolutions: [nyumbraPath('nearly')], wins: 60 }, familyAt(12, 6, 'Nyaminyut'), { amber: 3 }),
  nightReady: () => scene({ species: NYAMINYUT, level: 42, evolutions: [nyumbraPath('ready')], wins: 60 }, familyAt(12, 6, 'Nyaminyut'), { amber: 3 }),
}
