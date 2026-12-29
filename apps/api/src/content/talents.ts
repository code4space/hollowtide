import type { ConditionId, Role, TalentId } from '@hollowtide/contracts';
import { unfolded, type Receiver, type Skill, type SkillEffect } from './effects.js';
import { REACTIONS } from './reactions.js';
import { leaves, type Cue } from './set-up.js';
import { kindOf, skillsFor, ultimateOf, type Skilled } from './skills.js';
import { TRAITS } from './traits.js';
import { WEATHERS } from './weather.js';

type Test = (effect: SkillEffect, target: Skill['target']) => boolean;
interface TalentDef {
  name: string;
  // Part of the one sentence
  does: string;
  // Other words a player may look for
  words: string; test: Test;
}

// Somebody else on its side
const friends = (to: Receiver | undefined, target: Skill['target']) =>
  to === 'team' || to === 'next' || to === 'weakest' || (to === 'target' && (target === 'ally' || target === 'team'));
const foes = (to: Receiver, target: Skill['target']) => to === 'foes' || to === 'others' || (to === 'target' && (target === 'enemy' || target === 'foes'));
const gives = (...ids: ConditionId[]): Test => (effect, target) => effect.kind === 'condition' && ids.includes(effect.id) && friends(effect.to, target);
const burdens = (...ids: ConditionId[]): Test => (effect, target) => effect.kind === 'condition' && ids.includes(effect.id) && foes(effect.to, target);
const any = (...tests: Test[]): Test => (effect, target) => tests.some((test) => test(effect, target));
const kinds = (...wanted: SkillEffect['kind'][]): Test => ({ kind }) => wanted.includes(kind);
const status = (cue: Cue): Test => leaves(cue);

const TALENTS: Record<TalentId, TalentDef> = {
  heals: {
    name: 'Heals', does: 'heals the others', words: 'healing healer mends restores health regrowth',
    test: any((effect, target) => (effect.kind === 'heal' || effect.kind === 'restore') && friends(effect.to, target), gives('regen', 'tucked')),
  },
  shields: {
    name: 'Shields', does: 'shields the team', words: 'barriers barrier protects guards',
    test: any((effect, target) => effect.kind === 'barrier' && friends(effect.to, target), kinds('give', 'glass'), gives('guarded', 'threads', 'linked')),
  },
  taunts: { name: 'Draws hits', does: 'draws the hits to itself', words: 'taunts taunting lures covers protects tanks', test: kinds('taunt', 'lure', 'cover') },
  revives: { name: 'Revives', does: 'lifts up the fallen', words: 'revival raises fallen', test: kinds('revive') },
  cures: { name: 'Cures', does: 'cures what is bad', words: 'curing cleanses statuses', test: (effect, target) => effect.kind === 'pass' || ((effect.kind === 'cure' || effect.kind === 'bury') && friends(effect.to, target)) },
  strengthens: {
    name: 'Strengthens', does: 'makes the others stronger', words: 'buffs attack defence stronger helps',
    test: any((effect) => effect.kind === 'ready' && Boolean(effect.to), gives('atkUp', 'defUp', 'evasion', 'thorns', 'counter', 'mirror')),
  },
  quickens: {
    name: 'Quickens', does: 'gives the others their turn sooner', words: 'speeds faster speed turns cooldowns hurries hastens',
    test: any((effect) => effect.kind === 'hurry' && effect.to !== 'self', (effect, target) => effect.kind === 'refresh' && friends(effect.to, target), gives('spdUp')),
  },
  momentum: { name: 'Momentum', does: 'fills the bar for ultimates', words: 'ultimates bar battery', test: any(kinds('momentum', 'sap', 'discharge'), (effect) => effect.kind === 'gather' && effect.id === 'battery') },
  sweeps: {
    name: 'Hits all', does: 'hits every foe', words: 'sweeps area everyone splash all foes',
    test: (effect) => effect.kind === 'volley' || (effect.kind === 'hit' && (effect.to === 'foes' || Boolean(effect.splash))),
  },
  breaks: { name: 'Breaks Guard', does: 'breaks Guard fast', words: 'chips cracks guards reeling broken', test: (effect) => effect.kind === 'chip' || (effect.kind === 'hit' && Boolean(effect.guardDamage)) },
  strips: { name: 'Washes off', does: 'washes off barriers', words: 'strips steals removes barriers buffs', test: kinds('strip', 'steal', 'devour', 'feast') },
  weakens: { name: 'Weakens', does: 'makes foes weaker', words: 'debuffs attack defence down muffles withers', test: burdens('atkDown', 'defDown', 'withered', 'muffled', 'smitten', 'closed') },
  slows: { name: 'Slows', does: 'makes foes wait', words: 'delays slower speed', test: any(kinds('delay'), burdens('spdDown')) },
  burn: { name: 'Burns', does: 'burns foes', words: 'burning burn fire', test: status('burn') },
  chill: { name: 'Chills', does: 'chills foes', words: 'chilling chill freezes ice', test: status('chill') },
  shock: { name: 'Shocks', does: 'shocks foes', words: 'shocking shock stuns', test: status('shock') },
  poison: { name: 'Poisons', does: 'poisons foes', words: 'poisoning poison toxic', test: status('poison') },
  sleep: { name: 'Sends to sleep', does: 'puts foes to sleep', words: 'sleeping sleep', test: status('sleep') },
  marked: { name: 'Marks', does: 'marks foes', words: 'marking mark marked', test: status('marked') },
  weather: { name: 'Weather', does: 'changes the weather', words: 'rain sky climate', test: kinds('weather') },
  summons: { name: 'Calls help', does: 'calls a helper', words: 'summons summon helper', test: kinds('summon') },
};
export const TALENT_IDS = Object.keys(TALENTS) as TalentId[];

const LEADS: Record<Role, string> = { Tanker: 'Stands in front', Combat: 'Strikes hard', Support: 'Keeps the team going' };
const TOLD = 3;
const inWords = (parts: string[]) => parts.join(', ').replace(/, ([^,]*)$/, ' and $1');

export interface Gifts { talents: TalentId[]; gist: string; words: string[] }
const known = new Map<string, Gifts>();

const shows = ({ effects, target }: Skill, id: TalentId) => unfolded(effects).some((effect) => TALENTS[id].test(effect, target));

function read(creature: Skilled): Gifts {
  const [knack, element, signature] = skillsFor(creature);
  const { name, description, rules } = TRAITS[creature.kit];
  const branded = (id: TalentId) => rules.brands?.status === id;
  // Nothing smaller lifts anybody up again
  const lifts = (id: TalentId) => id === 'revives' && shows(ultimateOf(creature), id);
  // What is its own comes before what the whole element does
  const own = TALENT_IDS.filter((id) => shows(signature, id) || shows(knack, id) || branded(id) || lifts(id));
  const ids = [...own, ...TALENT_IDS.filter((id) => !own.includes(id) && shows(element, id))];
  const moves = [knack, element, signature, ultimateOf(creature)];
  const weathers = moves.flatMap(({ effects }) => unfolded(effects).flatMap((effect) => (effect.kind === 'weather' && effect.id ? [WEATHERS[effect.id].name] : [])));
  const reactions = Object.values(REACTIONS).filter(({ status: left, trigger }) => ids.includes(left) || creature.elements.includes(trigger)).map((reaction) => reaction.name);
  const text = [creature.role, ...creature.elements, name, ...moves.map((move) => move.name), ...weathers, ...reactions, ...ids.flatMap((id) => [TALENTS[id].name, TALENTS[id].words])];
  const does = ids.slice(0, TOLD).map((id) => TALENTS[id].does);
  return {
    talents: ids,
    // Some are known for their trait alone
    gist: `${LEADS[creature.role]}${does.length ? `: ${inWords(does)}` : ''}.${does.length < 2 ? ` ${description.split('. ')[0]}.` : ''}`,
    words: [...new Set(text.join(' ').toLowerCase().split(/[^a-z]+/).filter(Boolean))],
  };
}

export function giftsOf(creature: Skilled): Gifts {
  const key = kindOf(creature);
  const gifts = known.get(key) ?? read(creature);
  known.set(key, gifts);
  return gifts;
}

// Short words would be found in everything
const LEAST_LETTERS = 3;
export function answersTo(creature: Skilled, search: string): boolean {
  const asked = search.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  return asked.some(({ length }) => length >= LEAST_LETTERS) && asked.every((word) => giftsOf(creature).words.some((each) => each.startsWith(word)));
}
