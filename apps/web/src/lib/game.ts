import type { BattleMode, CareAct, Charm, Element, Food, Gift, Keepsake, NatureId, Resource, Role, Treat } from '@hollowtide/contracts'

export const ELEMENTS: Element[] = ['tide', 'ember', 'bloom', 'gale', 'stone', 'spark', 'frost', 'venom', 'gloom', 'lumen']
export const ROLES: Role[] = ['Tanker', 'Combat', 'Support']
export const CHARMS: Charm[] = ['reed', 'shell', 'pearl', 'moon']
export const KEEPSAKES: Keepsake[] = ['bell', 'wick', 'glass', 'feather', 'drop']
export const isKeepsake = (resource: Resource): resource is Keepsake => KEEPSAKES.some((keepsake) => keepsake === resource)

export const FOODS: Food[] = ['plum', 'kelp', 'nut', 'root', 'mint']
export const GIFTS: Gift[] = ['ribbon', 'marble', 'whistle', 'pebble', 'posy']
export const TREATS: Treat[] = [...FOODS, ...GIFTS]
export const isTreat = (resource: Resource): resource is Treat => TREATS.some((treat) => treat === resource)

export const CARE_NAMES: Record<CareAct, string> = {
  pet: 'Pet', feed: 'Feed', play: 'Play', talk: 'Talk', rest: 'Rest', gift: 'Give', practise: 'Practise',
}
export const CARE_ACTS = Object.keys(CARE_NAMES) as CareAct[]
export const NATURE_NAMES: Record<NatureId, string> = {
  playful: 'Playful', shy: 'Shy', curious: 'Curious', sleepy: 'Sleepy', mischievous: 'Mischievous', protective: 'Protective', affectionate: 'Affectionate',
}

export const TEAM_SIZE = 3

export const MODE_NAMES: Record<BattleMode, string> = { normal: 'Normal', highStakes: 'High Stakes', adventure: 'Adventure', tower: 'Tower', practice: 'Practice', duel: 'Duel', deep: 'The Undertow', trial: 'The Reflection' }
export const RESOURCE_NAMES: Record<Resource, string> = {
  draw: 'Searches', reed: 'Reed Charm', shell: 'Shell Charm', pearl: 'Pearl Charm', moon: 'Moon Charm', dust: 'Dust', shard: 'Shards',
  bell: 'Bell Shard', wick: 'Unburnt Wick', glass: 'Kiln Glass', feather: 'Vane Feather', drop: 'Still Drop',
  plum: 'Dew Plum', kelp: 'Kelp Cracker', nut: 'Ember Nut', root: 'Grumble Root', mint: 'Frost Mint',
  ribbon: 'Sail Ribbon', marble: 'Tide Marble', whistle: 'Reed Whistle', pebble: 'Warm Pebble', posy: 'Shore Posy',
  amber: 'Deep Amber', notes: 'Drift Notes', log: "Ship's Log", memoir: "Captain's Memoir",
}

// server sends percent, 0 to 100
export const formatChance = (chance: number) => `${Number(chance.toFixed(2))}%`

export const turnsOf = (turns: number) => `${turns} ${turns === 1 ? 'turn' : 'turns'}`

export const percentOf = (value: number, max: number) =>
  max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
