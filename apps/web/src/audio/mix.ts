import { SLEEPER_SOUNDS, type SoundName } from './names.ts'

/** The loudness of a fight in steps. Each is heard over the one before. */
export const LADDER = {
  note: [
    'buff', 'debuff', 'status', 'barrier', 'heal', 'resist', 'miss', 'resolve', 'summonAct', 'summonOut', 'sortTurn', 'blowGraze', 'guardChip', 'ward', 'swingLight', 'swingHeavy',
    'strikeTide', 'strikeEmber', 'strikeBloom', 'strikeGale', 'strikeStone', 'strikeSpark', 'strikeFrost', 'strikeVenom', 'strikeGloom', 'strikeLumen',
  ],
  hit: ['hit', 'weak', 'blowSolid'],
  crit: ['crit', 'shatter', 'blowHeavy', 'blowCrush', 'guardBreak'],
  signature: [
    'castTide', 'castEmber', 'castBloom', 'castGale', 'castStone', 'castSpark', 'castFrost', 'castVenom', 'castGloom', 'castLumen',
  ],
} as const satisfies Record<string, readonly SoundName[]>

/** Who gives way to whom when it gets crowded. */
export const RANK = { small: 0, note: 1, plain: 2, big: 3, moment: 4 } as const
export type Rank = (typeof RANK)[keyof typeof RANK]

const SMALL = ['hover', 'press', 'open', 'shut', 'tick', 'click', 'select', 'page', 'step', 'stepHop', 'stepTrot', 'stepGlide', 'stepHeavy', 'ringNear']
const BIG = [
  ...LADDER.crit, ...LADDER.signature, 'command', 'chain2', 'chain3', 'chain4', 'revive', 'waveFull', 'summonIn', 'ultCall', 'roar', 'faint',
]
const MOMENTS = ['ultRise', 'ultStrike', ...SLEEPER_SOUNDS]

const ranks = new Map<string, Rank>([
  ...SMALL.map((name) => [name, RANK.small] as const),
  ...LADDER.note.map((name) => [name, RANK.note] as const),
  ...BIG.map((name) => [name, RANK.big] as const),
  ...MOMENTS.map((name) => [name, RANK.moment] as const),
])

export const rankOf = (name: SoundName): Rank => ranks.get(name) ?? (/^(defeat|command)[A-Z]/.test(name) ? RANK.big : RANK.plain)
