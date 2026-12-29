import type { CreatureView, EvolutionNeedView, EvolutionPathView, MasteryBrief, MasteryRank, MasteryView, SkillView, SpeciesView, TrialView } from '@hollowtide/contracts'

// Friends in every state of growing, for tests and for tools/growth
const kind = (id: number, name: string, tier: SpeciesView['tier'], elements: SpeciesView['elements'], role: SpeciesView['role'], patch: Partial<SpeciesView> = {}): SpeciesView => ({
  id, name, sprite: name.toLowerCase(), elements, role, tier, base: { hp: 90, atk: 60, def: 90, spd: 40 }, weakTo: ['tide', 'bloom'], resists: ['spark'], source: 'wild', stage: { at: 2, of: 3 }, ...patch,
})
export const CAIRNOX = kind(2502, 'Cairnox', 4, ['stone'], 'Tanker')
export const DOLMENACE = kind(2503, 'Dolmenace', 6, ['stone', 'gloom'], 'Tanker', { stage: { at: 3, of: 3 } })
export const NYAMINYUT = kind(2411, 'Nyaminyut', 3, ['gale'], 'Tanker', { stage: { at: 1, of: 2 } })
export const NYUMBRA = kind(2412, 'Nyumbra', 7, ['gale', 'gloom'], 'Tanker', { source: 'branch', stage: { at: 2, of: 2 } })
export const REQUIMOTH = kind(2903, 'Requimoth', 6, ['gloom', 'venom'], 'Support', { stage: { at: 3, of: 3 } })

const touch = (rank: number): SkillView['rungs'] => [
  { rank: 3, name: 'Longer Shadow', text: 'The Guard it gives holds one turn longer', reached: rank >= 3 },
  { rank: 5, name: 'Bedrock', text: 'Whoever hits it while it guards loses 15 Momentum', reached: rank >= 5 },
]
const PRICES = [{ dust: 40, echoes: 0 }, { dust: 120, echoes: 0 }, { dust: 240, echoes: 2 }, { dust: 400, echoes: 4 }]
const DAMAGE = [150, 162, 174, 186, 198]
const MOMENTUM = [20, 20, 25, 25, 30]
const WARD = ['None', 'None', '5%', '5%', '8%']

function rung(rank: number): SkillView['next'] {
  const price = PRICES[rank - 1]
  if (!price) return null
  const opens = touch(rank).find((one) => one.rank === rank + 1)
  return {
    rank: rank + 1, ...price,
    grows: [
      { icon: 'damage', label: 'Damage', from: `${DAMAGE[rank - 1]}%`, to: `${DAMAGE[rank]}%` },
      { icon: 'momentum', label: 'Momentum', from: String(MOMENTUM[rank - 1]), to: String(MOMENTUM[rank]) },
      { icon: 'guard', label: 'Damage it takes afterwards', from: WARD[rank - 1]!, to: WARD[rank]! },
    ].filter(({ from, to }) => from !== to) as NonNullable<SkillView['next']>['grows'],
    opens: opens ? { name: opens.name, text: opens.text } : null,
  }
}
// The same ability at any rank
export const abilityAt = (rank: number, patch: Partial<SkillView> = {}): SkillView => ({
  id: 'slab', name: 'Slab Slam', description: 'Drops its own weight on one foe', rank, maxRank: 5, slot: 'element', cooldown: 2, target: 'enemy', element: 'stone', signature: false,
  upgradeCost: PRICES[rank - 1]?.dust ?? null, rankBonus: 8, next: rung(rank), rungs: touch(rank), grows: null, unlocksAt: null,
  facts: [{ icon: 'damage', text: `${DAMAGE[rank - 1]}% damage` }, { icon: 'momentum', text: `${MOMENTUM[rank - 1]} Momentum` }], ...patch,
})

const GIFTS = [
  ['Familiar Face', 2, 'Rings of this family glow 10% wider'], ['Old Tricks', 5, 'Ability ranks cost a fifth less dust'],
  ['Second Nature', 9, 'Its role passive is a fifth stronger'], ['Quick Study', 14, 'Learns 25% faster everywhere'],
  ['House Crest', 20, 'A crest on its card, and 10 Momentum at the start of a fight, once for each team'],
] as const
export const SOURCES = ['Meet and befriend its kind again', 'Raise it to its next form', 'Pass its trial', 'Grow closer to it, one for each affinity rank', 'Let it sing the Old Songs at the Tide Mill']
// Named by its crest, like on the server
export function familyAt(earned: number, echoes: number): MasteryView {
  const rank = GIFTS.filter(([, at]) => at <= earned).length as MasteryRank
  return {
    family: 2501, name: GIFTS[rank - 1]?.[0] ?? 'Stranger', rank, echoes, earned, next: GIFTS.find(([, at]) => at > earned)?.[1] ?? null, sources: SOURCES,
    gifts: GIFTS.map(([gift, at, text], index) => ({ rank: (index + 1) as MasteryRank, name: gift, text, at, reached: at <= earned })),
  }
}
export const briefOf = ({ family, rank, echoes }: MasteryView): MasteryBrief => ({ family, rank, echoes })

export const need = (need: Partial<EvolutionNeedView> & Pick<EvolutionNeedView, 'kind' | 'text'>): EvolutionNeedView => {
  const { progress = 0, target = 1 } = need
  return { known: true, cost: null, ...need, progress, target, met: need.met ?? (need.known !== false && progress >= target) }
}

export const trial = (patch: Partial<TrialView> = {}): TrialView => ({
  name: 'The Ring of Standing Stones',
  text: 'Eleven stones stand around the pool. It counts twelve in the water. The twelfth looks back.',
  vow: { id: 'nobodyFalls', name: 'Nobody falls', text: 'Win, and nobody on your side goes down on the way' },
  level: 36, foes: { count: 3, elements: ['stone', 'gloom'] }, tries: 0, passed: false, opensWith: null, ...patch,
})

export function stats(level: number, tier: number) {
  const size = (share: number) => Math.round(share * (tier + 5) * (1 + level / 9))
  return { hp: size(12), atk: size(5), def: size(8), spd: size(3) }
}

const passive = { name: 'Broad Back', description: 'Takes 15% of what would hit its neighbours' }
const trait = { name: 'Old Patience', description: 'Hits harder the longer it has waited' }
const changes = (species: SpeciesView): EvolutionPathView['changes'] => ({
  stats: stats(36, species.tier), role: species.role, passive, trait: { name: 'Older Patience', description: 'Hits much harder the longer it has waited' },
  knack: { name: 'Lean In', description: 'Takes the next blow for a friend' }, element: { name: 'Slab Slam', description: 'Drops its own weight on one foe' },
  signature: { name: 'Long Shadow', description: 'Falls over the whole other side and slows it' }, ultimate: { name: 'Henge', description: 'Raises the ring and lets nobody out' },
})

// Everything still to do, half way, and ready
export function greatPath(stage: 'begun' | 'nearly' | 'ready', patch: Partial<EvolutionPathView> = {}): EvolutionPathView {
  const [done, near] = [stage === 'ready', stage !== 'begun']
  return {
    speciesId: 2503, species: DOLMENACE, whisper: 'It has started to cast two shadows.', ready: done,
    needs: [
      need({ kind: 'level', text: 'Reach level 36', progress: near ? 36 : 31, target: 36 }),
      need({ kind: 'bond', text: 'Be Friendly with it', progress: near ? 3 : 2, target: 3 }),
      need({ kind: 'memory', text: 'Take 30 blows for a friend', progress: near ? 30 : 22, target: 30 }),
      need({ kind: 'amber', text: '1 Deep Amber', progress: near ? 1 : 0, target: 1, cost: 'amber' }),
      need({ kind: 'echoes', text: '3 echoes of its family', progress: near ? 3 : 1, target: 3, cost: 'echoes' }),
      need({ kind: 'trial', text: 'Pass its trial, with the vow kept', progress: done ? 1 : 0, target: 1 }),
    ],
    trial: trial({ passed: done, tries: near ? 2 : 0, opensWith: near ? null : 'Reach level 34' }),
    changes: changes(DOLMENACE), ...patch,
  }
}
export const hiddenPath: EvolutionPathView = {
  speciesId: 2507, species: null, whisper: 'Something green has asked it for a place to sit.', ready: false, changes: null,
  needs: [
    need({ kind: 'level', text: 'Reach level 36', progress: 31, target: 36 }),
    need({ kind: 'fed', text: 'It wants to be left alone for a while.', known: false, target: 0 }),
    need({ kind: 'echoes', text: '3 echoes of its family', progress: 1, target: 3, cost: 'echoes' }),
    need({ kind: 'trial', text: 'Pass its trial, with the vow kept', target: 1 }),
  ],
  trial: trial({ name: 'The Green Pool', text: 'The moss grows towards the middle. So does the reflection.', vow: { id: 'everybodyWhole', name: 'Everybody whole', text: 'Win while your team still has more than half of all its HP' }, opensWith: 'Reach level 34' }),
}

export const makeKin = (patch: Partial<CreatureView> = {}): CreatureView => ({
  id: 'c1', gist: 'Stands in front, and hits slowly.', talents: ['taunts'], species: CAIRNOX, level: 31, exp: 420, expToNext: 900, levelCap: 60, star: 2, maxStar: 5, starUpCost: 40,
  temperament: { id: 'stout', name: 'Stout', up: 'def', down: 'spd' }, stats: stats(31, 4), power: 1240,
  skills: [
    abilityAt(4, { id: 'lean', name: 'Lean In', slot: 'knack', description: 'Takes the next blow for a friend', element: null, target: 'ally' }),
    abilityAt(2),
    abilityAt(1, { id: 'shadow', name: 'Long Shadow', slot: 'signature', signature: true, description: 'Falls over the whole other side', cooldown: 4, target: 'foes', grows: 'It also slows them' }),
  ],
  ultimate: { id: 'henge', name: 'Henge', description: 'Raises the ring and lets nobody out', target: 'foes', element: 'stone', facts: [{ icon: 'damage', text: '240% damage' }], training: 12 },
  passive, trait, wins: 41,
  starNext: { star: 3, shards: 40, levelCap: { from: 60, to: 90 }, stats: { from: stats(31, 4), to: scaled(stats(31, 4), 1.04) }, opens: { name: 'Steady', text: 'What its role does for it works a tenth better' } },
  starRungs: starRungs(2), origin: 'raised', mastery: briefOf(familyAt(7, 1)), awayUntil: null,
  bond: { affinity: 180, rank: 2, rankName: 'Friendly', from: 120, next: 240, nature: 'protective', mood: 'content', look: { skin: false, accessory: false, voice: false } },
  evolutions: [greatPath('begun'), hiddenPath], ...patch,
})

export const scaled = ({ hp, atk, def, spd }: CreatureView['stats'], by: number) => ({ hp: Math.round(hp * by), atk: Math.round(atk * by), def: Math.round(def * by), spd: Math.round(spd * by) })
export const starRungs = (star: number): CreatureView['starRungs'] => [
  { star: 3, name: 'Steady', text: 'What its role does for it works a tenth better', reached: star >= 3 },
  { star: 4, name: 'Practised', text: 'Its ultimate is 6% stronger', reached: star >= 4 },
  { star: 5, name: 'Radiant', text: 'Its signature is ready one round sooner at the start, and it shines', reached: star >= 5 },
]
const CAPS = [30, 60, 90, 120, 150]
const SHARDS = [20, 40, 80, 120]
export function atStar(kin: CreatureView, star: number): CreatureView {
  const now = scaled(stats(kin.level, kin.species.tier), 1.04 ** (star - 2))
  const opens = starRungs(star).find((one) => one.star === star + 1)
  const shards = SHARDS[star - 1]
  return {
    ...kin, star, stats: now, levelCap: CAPS[star - 1]!, starUpCost: shards ?? null, starRungs: starRungs(star),
    starNext: shards === undefined ? null : { star: star + 1, shards, levelCap: { from: CAPS[star - 1]!, to: CAPS[star]! }, stats: { from: now, to: scaled(now, 1.04) }, opens: opens ? { name: opens.name, text: opens.text } : null },
  }
}
