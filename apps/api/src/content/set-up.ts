import type { StatusKind } from '@hollowtide/contracts';
import { COATS } from './conditions.js';
import { unfolded, type SkillEffect } from './effects.js';
import { REACTIONS } from './reactions.js';
import { knownSkills, oncePerKind, type Skilled } from './skills.js';
import { TRAITS, type HitMoment, type TraitRules } from './traits.js';

// What one member leaves and another makes use of
export type Cue = StatusKind | 'marked';
// Chance for each member that takes part, attack when all of them do
export const SET_UP = { name: 'Set Up', chance: 0.12, turns: 2, attack: 1.08 };
export interface SetUp { cues: Cue[]; chance: number; attack: number }
const CUES: Cue[] = ['burn', 'chill', 'shock', 'poison', 'sleep', 'marked'];

export const leaves = (cue: Cue) => (effect: SkillEffect) => (effect.kind === 'status' && effect.status === cue)
  || (effect.kind === 'condition' && (effect.id === cue || COATS[effect.id] === cue || (effect.id === 'glare' && cue === 'marked')));
export const uses = (cue: Cue) => (effect: SkillEffect) => ('perFoe' in effect && effect.perFoe?.status === cue)
  || (effect.kind === 'hit' && (effect.bonus?.when === cue || (cue === 'marked' && Boolean(effect.sureIfMarked)))) || (effect.kind === 'assist' && cue === 'marked')
  || ((effect.kind === 'douse' || effect.kind === 'spread' || effect.kind === 'snuff') && effect.status === cue);

const MOMENTS: Partial<Record<HitMoment, Cue>> = { poisoned: 'poison', cracked: 'burn' };
const DAMPENED: Partial<Record<NonNullable<TraitRules['dampens']>['foes'], Cue>> = { chilled: 'chill', poisoned: 'poison', marked: 'marked' };
export function likes(cue: Cue, { dealsMore, dampens, critAgainst, feedsOnBurns, feedsOnPoison, poisonLonger, deepSleep, overlays, wire, watches }: TraitRules): boolean {
  const fed = { burn: feedsOnBurns, poison: feedsOnPoison ?? poisonLonger ?? wire, sleep: deepSleep, chill: 0, shock: wire, marked: watches }[cue];
  return Boolean(fed) || overlays?.from === cue || critAgainst?.when === cue || (dealsMore !== undefined && MOMENTS[dealsMore.when] === cue) || (dampens !== undefined && DAMPENED[dampens.foes] === cue);
}

type Member = Skilled & { level: number };
const does = (member: Member, test: (effect: SkillEffect) => boolean) => knownSkills(member).some(({ effects }) => unfolded(effects).some(test));
const leavesAny = (cue: Cue, member: Member) => TRAITS[member.kit].rules.brands?.status === cue || does(member, leaves(cue));
const takesAny = (cue: Cue, member: Member) =>
  (cue !== 'marked' && member.elements.includes(REACTIONS[cue].trigger)) || likes(cue, TRAITS[member.kit].rules) || does(member, uses(cue));

const tiesOf = oncePerKind((member) => ({ brings: CUES.filter((cue) => leavesAny(cue, member)), takes: CUES.filter((cue) => takesAny(cue, member)) }));
export const brings = (cue: Cue, member: Member) => tiesOf(member).brings.includes(cue);
const makesUseOf = (cue: Cue, member: Member) => tiesOf(member).takes.includes(cue);
export function setUpOf(team: Member[]): SetUp | null {
  const takesPart = (cue: Cue, member: Member) => {
    const [gives, takes] = [brings(cue, member), makesUseOf(cue, member)];
    return team.some((other) => other !== member && ((gives && makesUseOf(cue, other)) || (takes && brings(cue, other))));
  };
  const cues = CUES.filter((cue) => team.some((member) => takesPart(cue, member)));
  const members = team.filter((member) => cues.some((cue) => takesPart(cue, member)));
  return cues.length ? { cues, chance: SET_UP.chance * members.length, attack: members.length === team.length && members.length > 2 ? SET_UP.attack : 1 } : null;
}
