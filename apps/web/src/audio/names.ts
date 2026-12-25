export const TRACKS = [
  'title', 'harbor', 'drybell', 'lanternmire', 'kiln', 'vane', 'stillwater',
  'battle', 'rival', 'warden', 'finale', 'tower',
] as const

export const SOUNDS = [
  'click', 'tick', 'select', 'notify', 'faint', 'hit', 'lose', 'win', 'evolve', 'heal', 'roar', 'grow',
  'crit', 'weak', 'resist', 'miss', 'barrier', 'shatter', 'buff', 'debuff', 'status',
  'charmThrow', 'charmShake', 'caught', 'escape', 'reward', 'levelUp', 'claim', 'page', 'step',
  'bell', 'wind', 'wave',
  'castTide', 'castEmber', 'castBloom', 'castGale', 'castStone',
  'castSpark', 'castFrost', 'castVenom', 'castGloom', 'castLumen',
] as const

export const JINGLES = ['victory', 'defeat', 'caught', 'evolved'] as const

export type ScoreName = (typeof TRACKS)[number]
export type SoundName = (typeof SOUNDS)[number]
export type JingleName = (typeof JINGLES)[number]
