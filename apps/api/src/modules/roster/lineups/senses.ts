import type { ConditionId } from '@hollowtide/contracts';
import { CONDITIONS } from '../../../content/conditions.js';
import type { EffectKind, Receiver, SkillEffect } from '../../../content/effects.js';
import type { TraitRules } from '../../../content/traits.js';
import { PER_MOMENTUM } from '../../../engine/foresight.js';

// What a move can be good for
export const SENSES = ['strike', 'sweep', 'lasting', 'crack', 'open', 'heal', 'shield', 'draw', 'armour', 'hold', 'weaken', 'spur', 'tempo', 'momentum', 'sky'] as const;
export type Sense = (typeof SENSES)[number];
export type Worths = Partial<Record<Sense, number>>;

const KINDS: Partial<Record<EffectKind, Sense>> = {
  hit: 'strike', volley: 'strike', assist: 'strike', douse: 'strike', storm: 'strike', muster: 'strike', crush: 'strike', ripen: 'strike', later: 'strike', recoil: 'armour',
  heal: 'heal', restore: 'heal', tie: 'heal', revive: 'heal', pass: 'heal', cure: 'heal', feast: 'heal', devour: 'armour', swallow: 'open', release: 'armour',
  barrier: 'shield', give: 'shield', glass: 'shield', mend: 'shield', anchor: 'shield',
  taunt: 'draw', lure: 'draw', cover: 'draw', hide: 'armour', roll: 'strike', snuff: 'lasting',
  delay: 'hold', strip: 'open', steal: 'open', chip: 'crack',
  momentum: 'momentum', sap: 'momentum', refresh: 'tempo', hurry: 'tempo', again: 'tempo', encore: 'spur', weather: 'sky', summon: 'lasting',
};
const CONDITION_SENSES: Partial<Record<ConditionId, Sense>> = {
  regen: 'heal', heartstring: 'heal', atkUp: 'spur', pressed: 'spur', spdUp: 'tempo',
  thorns: 'lasting', counter: 'lasting', mirror: 'shield', cinders: 'lasting', static: 'hold', cloak: 'weaken', toxin: 'lasting', glare: 'open',
  marked: 'open', defDown: 'open', seeded: 'lasting', fuse: 'strike', muffled: 'hold', held: 'hold', spdDown: 'weaken', atkDown: 'weaken', smitten: 'weaken', withered: 'weaken',
};
const STATUS_SENSES = { burn: 'lasting', poison: 'lasting', chill: 'weaken', shock: 'hold', sleep: 'hold' } as const;

const toSelf = (effect: SkillEffect) => 'to' in effect && effect.to === ('self' satisfies Receiver);
export function senseOf(effect: SkillEffect): Sense {
  if (effect.kind === 'status' || effect.kind === 'spread') return STATUS_SENSES[effect.status];
  if (effect.kind === 'ready') return effect.to ? 'spur' : 'strike';
  if (effect.kind === 'condition') {
    const { good } = CONDITIONS[effect.id];
    const sense = CONDITION_SENSES[effect.id] ?? (good ? 'shield' : 'weaken');
    return toSelf(effect) && (sense === 'shield' || sense === 'heal') ? 'armour' : sense;
  }
  const sense = KINDS[effect.kind] ?? 'strike';
  return toSelf(effect) && (sense === 'shield' || sense === 'heal') ? 'armour' : sense;
}

// What a trait does for the team each turn, roughly
const TRAIT_SENSES: { [K in keyof TraitRules]?: [Sense, (rule: NonNullable<TraitRules[K]>) => number] } = {
  hums: ['momentum', (gain) => gain * 2 * PER_MOMENTUM], slipGives: ['momentum', (gain) => gain * 0.4 * PER_MOMENTUM], stokes: ['momentum', ({ momentum }) => momentum * 0.4 * PER_MOMENTUM],
  hosts: ['momentum', ({ momentum }) => momentum * 0.3 * PER_MOMENTUM],
  springs: ['heal', (share) => share * 2.4], sings: ['heal', ({ upTo }) => upTo * 1.2], bottle: ['heal', (share) => share * 0.3], feedsOnPoison: ['heal', (share) => share], feedsOnBurns: ['heal', (share) => share],
  lifeline: ['shield', (scale) => scale * 0.08], opensWith: ['shield', (scale) => scale * 0.08], shelter: ['shield', (share) => share * 0.6], clearMinds: ['shield', () => 0.03], statusShorter: ['shield', () => 0.03],
  dampens: ['weaken', ({ by }) => by * 0.4], salvages: ['armour', (scale) => scale * 0.04], keepsBarrier: ['armour', (share) => share * 0.15], tipsOver: ['armour', (share) => share * 0.4],
  swift: ['tempo', (share) => share * 0.3], leadsIn: ['spur', (share) => share * 0.3], anotherTurn: ['tempo', () => 0.06], mourners: ['spur', (share) => share * 0.2],
  splinters: ['lasting', (power) => power * 0.15], lastWord: ['lasting', (power) => power * 0.15],
};
export function sensesOfTrait(rules: TraitRules): Worths {
  const worths: Worths = {};
  for (const key of Object.keys(rules) as (keyof TraitRules)[]) {
    const [sense, weigh] = (TRAIT_SENSES[key] ?? []) as [Sense?, ((rule: unknown) => number)?];
    if (sense && weigh) worths[sense] = (worths[sense] ?? 0) + weigh(rules[key]);
  }
  return worths;
}
