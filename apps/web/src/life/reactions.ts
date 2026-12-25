import type { AffinityRank, CareAct, CareOutcome, NatureId } from '@hollowtide/contracts'
import type { ActName } from './acts'
import { DEVOTED } from './temper'

export const REACTIONS = [
  'loved', 'liked', 'shy', 'bored', 'disliked', 'fed', 'petted', 'played', 'talked', 'rested', 'gifted', 'practised',
  'win', 'lose', 'hurt', 'levelUp', 'evolve', 'greet', 'startled', 'wish',
] as const
export type Reaction = (typeof REACTIONS)[number]
// Several run into each other
export type Reactions = Reaction | readonly Reaction[]

const CORE: Record<Reaction, readonly ActName[]> = {
  loved: ['adore'], liked: ['pleased'], shy: ['blush'], bored: ['sigh'], disliked: ['refuse', 'turnBack'],
  fed: ['munch'], petted: ['leanIn'], played: ['romp'], talked: ['listen'], rested: ['flop'], gifted: ['receive'], practised: ['drill'],
  win: ['cheer'], lose: ['droop'], hurt: ['wince'], levelUp: ['swellUp'], evolve: ['gather'], greet: ['hello'], startled: ['jolt'], wish: ['ask'],
}

type Tone = 'warm' | 'thing' | 'active' | 'cold' | 'jump' | 'big' | 'calm'
const TONES: Record<Reaction, Tone> = {
  loved: 'warm', liked: 'warm', petted: 'warm', talked: 'warm', greet: 'warm', fed: 'thing', gifted: 'thing', played: 'active', practised: 'active',
  bored: 'cold', disliked: 'cold', lose: 'cold', hurt: 'jump', startled: 'jump', win: 'big', levelUp: 'big', evolve: 'big', rested: 'calm', shy: 'calm', wish: 'calm',
}

// What each nature does before and after
type Frame = readonly [before: readonly ActName[], after: readonly ActName[]]
const WAYS: Record<NatureId, Record<Tone, Frame>> = {
  playful: { warm: [[], ['bounce']], thing: [['pounce'], []], active: [['skip'], ['twirl']], cold: [[], ['fidget']], jump: [[], ['shake']], big: [[], ['twirl']], calm: [['skip'], []] },
  shy: { warm: [['backAway'], ['peek']], thing: [['backAway', 'peek'], []], active: [['shrink'], []], cold: [['shrink'], []], jump: [[], ['shrink', 'peek']], big: [[], ['blush']], calm: [['fidget'], []] },
  curious: { warm: [['tilt'], []], thing: [['inspect'], []], active: [[], ['inspect']], cold: [[], ['look']], jump: [[], ['tiptoe', 'inspect']], big: [[], ['tiptoe']], calm: [['tilt'], []] },
  sleepy: { warm: [['yawn'], []], thing: [['yawn'], ['nod']], active: [['yawn'], ['rest']], cold: [[], ['nod']], jump: [[], ['yawn']], big: [['yawn'], ['flop']], calm: [['yawn'], []] },
  mischievous: { warm: [[], ['snicker']], thing: [['snatch'], ['runOff', 'snicker']], active: [['feint'], []], cold: [[], ['sneak']], jump: [[], ['snicker']], big: [[], ['snicker', 'strut']], calm: [['sneak'], []] },
  protective: { warm: [['standFront'], []], thing: [['guard'], []], active: [['stamp'], []], cold: [[], ['scan']], jump: [[], ['standFront', 'scan']], big: [[], ['salute']], calm: [['scan'], []] },
  affectionate: { warm: [[], ['nuzzle']], thing: [[], ['nuzzle']], active: [[], ['wiggle']], cold: [[], ['gaze']], jump: [[], ['nuzzle']], big: [[], ['wiggle', 'nuzzle']], calm: [['gaze'], []] },
}

// Nobody hides this the same way
const DISLIKED: Record<NatureId, readonly ActName[]> = {
  playful: ['refuse', 'fidget', 'turnBack'], shy: ['shrink', 'refuse', 'turnBack'], curious: ['glance', 'refuse', 'turnBack'], sleepy: ['refuse', 'nod', 'turnBack'],
  mischievous: ['feint', 'refuse', 'sneak'], protective: ['stamp', 'refuse', 'scan'], affectionate: ['refuse', 'droop', 'gaze'],
}

function wayOf(kind: Reaction, nature: NatureId, rank: AffinityRank = 1): ActName[] {
  if (kind === 'greet' && rank >= DEVOTED) return ['rush', ...CORE.greet, ...WAYS[nature].warm[1], 'own']
  if (kind === 'disliked') return [...DISLIKED[nature]]
  const [before, after] = WAYS[nature][TONES[kind]]
  // Not sure about you yet
  const wary = rank === 0 && TONES[kind] === 'warm' ? (['glance'] as const) : []
  return [...new Set([...wary, ...before, ...CORE[kind], ...after])]
}
const allOf = (kinds: Reactions) => (typeof kinds === 'string' ? [kinds] : kinds)
export const reactionOf = (kinds: Reactions, nature: NatureId, rank?: AffinityRank): ActName[] => [...new Set(allOf(kinds).flatMap((kind) => wayOf(kind, nature, rank)))]
// Without the frills, in the middle of a fight or for those who want it calm
export const plainReactionOf = (kinds: Reactions): ActName[] => allOf(kinds).flatMap((kind) => CORE[kind])
export const isUrgent = (kinds: Reactions) => allOf(kinds).some((kind) => TONES[kind] === 'jump')

const DONE: Record<CareAct, Reaction> = { pet: 'petted', feed: 'fed', play: 'played', talk: 'talked', rest: 'rested', gift: 'gifted', practise: 'practised' }

// Does it first, then says what it thought of it
export const answerTo = (act: CareAct, outcome: CareOutcome, grew = false): readonly Reaction[] => [
  ...(outcome === 'loved' || outcome === 'liked' ? [DONE[act]] : []), outcome, ...(grew ? (['levelUp'] as const) : []),
]
