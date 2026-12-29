import type { FactIcon } from '@hollowtide/contracts';
import { CONDITIONS, FUSE_GROWS, STACKS } from './conditions.js';
import type { EffectKind, HitEffect, PerStack, Receiver, Skill, SkillEffect } from './effects.js';
import type { EffectOf } from './strength.js';
import { SUMMONS } from './summons.js';
import { WEATHERS } from './weather.js';

// One number of an ability, or one thing it can do
export interface Measure { icon: FactIcon; label: string; value: string }

const percent = (share: number) => `${Math.round(share * 100)}%`;
const count = (amount: number, one: string) => `${amount} ${one}${amount === 1 ? '' : 's'}`;
const turnsText = (turns: number) => (turns ? count(turns, 'turn') : 'until its next turn');
const YES = 'yes';
const WHO: Record<Receiver, string> = { target: '', self: ' for itself', team: ' for the team', foes: ' on every foe', others: ' on the other foes', next: ' for the next teammate', weakest: ' for the weakest' };
const measure = (icon: FactIcon, label: string, value: string): Measure => ({ icon, label, value });
const when = (condition: unknown, ...measures: Measure[]) => (condition ? measures : []);

const perStackOf = (icon: FactIcon, what: string, perStack?: PerStack) => (perStack ? [measure(icon, `${what} for each ${STACKS[perStack.of]}`, `+${percent(perStack.by)}`)] : []);

const hitMeasures = ({ power, hits = 1, bonus, perFoe, perHeld, perStack, critBonus, guardDamage, ignoreDefence, drain, splash, roll }: HitEffect): Measure[] => [
  measure('damage', 'Damage', `${hits > 1 ? `${hits} x ` : ''}${percent(power)}`),
  ...when(bonus, measure('damage', `Bonus damage${bonus?.when === 'wounded' ? ' below half HP' : ''}`, percent(bonus?.by ?? 0))),
  ...when(perFoe, measure('damage', `More for each foe with ${perFoe?.status}`, percent(perFoe?.by ?? 0))),
  ...when(perHeld, measure('damage', 'More for each effect held', percent(perHeld ?? 0))),
  ...perStackOf('damage', 'Damage', perStack),
  ...when(roll, measure('damage', 'Its roll counts', `${roll} x`)),
  ...when(critBonus, measure('damage', 'Critical chance', `+${percent(critBonus ?? 0)}`)),
  ...when(ignoreDefence, measure('damage', 'Defence ignored', percent(ignoreDefence ?? 0))),
  ...when(guardDamage, measure('guard', 'Guard chipped', `+${guardDamage}`)),
  ...when(splash, measure('damage', 'On the other foes', percent(splash ?? 0))),
  ...when(drain, measure('heal', 'Restored from the damage', percent(drain ?? 0))),
];

type Measures = { [K in EffectKind]: (effect: EffectOf<K>) => Measure[] };
const MEASURES: Measures = {
  hit: hitMeasures,
  volley: ({ power, shots, critBonus, strays }) => [measure('damage', 'Damage', `${shots} x ${percent(power)}`), ...when(critBonus, measure('damage', 'Critical chance', `+${percent(critBonus ?? 0)}`)), ...when(strays, measure('damage', 'Lands on another foe', YES))],
  assist: ({ power, ifMarked }) => [measure('damage', 'Each teammate', percent(power)), measure('damage', 'Each teammate, if Marked', percent(ifMarked))],
  muster: ({ power }) => [measure('damage', 'Each of the team', percent(power))],
  douse: ({ status, power }) => [measure('damage', `For each ${status} put out`, percent(power))],
  storm: ({ power }) => [measure('special', 'Lightning', percent(power))],
  crush: ({ share }) => [measure('damage', 'Of max HP', percent(share))],
  ripen: ({ status, boost = 1 }) => [measure('damage', `Ripened ${status}`, percent(boost))],
  recoil: ({ share }) => [measure('special', 'Costs of its own HP', percent(share))],
  status: ({ status, chance, to }) => [measure('status', `Chance of ${status}${WHO[to]}`, percent(chance))],
  spread: ({ status }) => [measure('status', `Spreads ${status}`, YES)],
  condition: ({ id, to, turns, amount = CONDITIONS[id].amount, readies, keen, slows }) => {
    const label = `${CONDITIONS[id].name}${WHO[to]}`;
    return [
      ...when(id !== 'muffled', measure(CONDITIONS[id].good ? 'buff' : 'debuff', label, percent(amount))), ...when(id === 'fuse', measure('debuff', 'For each hit until then', percent(FUSE_GROWS))),
      measure(CONDITIONS[id].good ? 'buff' : 'debuff', `${label} lasts`, turnsText(turns)),
      ...when(readies, measure('buff', 'Critical hit after a slip', YES)), ...when(keen, measure('debuff', 'Sees through slips and hiding', YES)), ...when(slows, measure('debuff', 'Slows attackers', YES)),
    ];
  },
  heal: ({ share, to, perFoe, perHeld, perStack }) => [
    ...when(share, measure('heal', `Healing${WHO[to]}`, percent(share))), ...when(perFoe, measure('heal', `Healing for each foe with ${perFoe?.status}`, percent(perFoe?.by ?? 0))),
    ...when(perHeld, measure('heal', 'Healing for each effect held', percent(perHeld ?? 0))), ...perStackOf('heal', 'Healing', perStack),
  ],
  tie: ({ share, turns }) => [measure('buff', 'Shared healing', percent(share)), measure('buff', 'The string holds', turnsText(turns))],
  restore: ({ share, to }) => [measure('heal', `Lost HP given back${WHO[to]}`, percent(share))],
  revive: ({ share, otherwise }) => [measure('special', 'HP of whoever stands up', percent(share)), ...measuresIn(otherwise)],
  barrier: ({ scale, to, perFoe, perStack }) => [measure('barrier', `Barrier${WHO[to]}`, percent(scale)), ...when(perFoe, measure('barrier', `Barrier for each foe with ${perFoe?.status}`, `+${percent(perFoe?.by ?? 0)}`)), ...perStackOf('barrier', 'Barrier', perStack)],
  give: ({ scale }) => [measure('barrier', 'Barrier to give', percent(scale))],
  glass: ({ share, scale, turns }) => [measure('barrier', 'Caught by its glass', percent(share)), measure('barrier', 'Glass holds, of its HP', percent(scale)), measure('barrier', 'Glass lasts', turnsText(turns))],
  mend: ({ guard, to }) => [measure('guard', `Guard mended${WHO[to]}`, String(guard))],
  chip: ({ guard }) => [measure('guard', 'Guard chipped', `+${guard}`)],
  cure: ({ to }) => [measure('special', `Cure${WHO[to]}`, YES)],
  ready: ({ power = 0, crit, guard, hits, burns, seeks }) => [
    ...when(power > 0.005, measure('buff', 'Next hit', `+${percent(power)}`)), ...when(crit, measure('buff', 'Next hit is critical', YES)), ...when(guard, measure('guard', 'Next hit chips', `+${guard}`)),
    ...when(hits, measure('buff', 'More hits next time', `+${hits}`)), ...when(burns, measure('status', 'Next hit burns', YES)), ...when(seeks, measure('buff', 'Next hit finds a weakness', YES)),
  ],
  momentum: ({ amount }) => [measure('momentum', 'Momentum', String(amount))],
  sap: ({ amount }) => [measure('momentum', 'Momentum taken', String(amount))],
  refresh: ({ turns, to }) => [measure('tempo', `Cooldowns${WHO[to]}`, `-${turns}`)],
  roll: ({ by, upTo }) => [measure('buff', 'Roll grows by', percent(by)), measure('buff', 'Roll grows up to', percent(upTo))],
  hurry: ({ to }) => [measure('tempo', to === 'self' ? 'Acts first next round' : 'Teammates act sooner', YES)],
  delay: () => [measure('tempo', 'Moved to the end of the round', YES)],
  weather: ({ id }) => [measure('weather', 'Weather', id ? WEATHERS[id].name : 'clear')],
  summon: ({ id, rounds, boost = 1 }) => [measure('summon', `${SUMMONS[id].name} stays`, count(rounds, 'round')), measure('summon', `Strength of the ${SUMMONS[id].name}`, percent(boost))],
  encore: ({ share }) => [measure('special', 'Strength of the encore', percent(share))],
  // Told apart from what happens at once
  later: ({ effects }) => measuresIn(effects).map(({ icon, label, value }) => ({ icon, label: `Next turn: ${label.toLowerCase()}`, value })),
  snuff: ({ status, gives }) => measuresIn(gives).map(({ icon, label, value }) => ({ icon, label: `If it had ${status}: ${label.toLowerCase()}`, value })),
  strip: () => [measure('debuff', 'Washes away barrier and one buff', YES)],
  steal: ({ what }) => [measure('special', what === 'barrier' ? 'Takes over the barrier' : 'Takes over one buff', YES)],
  pass: () => [measure('special', 'Hands on all that is bad', YES)],
  devour: () => [measure('heal', 'Eats the barrier', YES)],
  swallow: ({ hands }) => [measure('special', 'Swallows one effect', YES), ...when(hands, measure('buff', 'Hands on what helped a foe', YES))],
  gather: ({ id, by }) => [id === 'battery' ? measure('momentum', 'Momentum stored', String(by)) : measure('buff', id === 'clover' ? 'Clover grown' : 'Rises', id === 'clover' ? String(by) : count(by, 'time'))],
  spend: ({ id }) => [measure('special', `Uses up every ${STACKS[id]}`, YES)],
  bury: ({ to }) => [measure('special', `Buries everything bad${WHO[to]}`, YES)],
  nap: () => [measure('stance', 'Asleep until its next turn', YES)],
  repay: ({ share }) => [measure('damage', 'Of the lost HP falls on the foes', percent(share))],
  mishap: ({ ways }) => measuresIn(ways).map(({ icon, label, value }) => ({ icon, label: `Perhaps: ${label.toLowerCase()}`, value })),
  discharge: () => [measure('momentum', 'Gives out all it stored', YES)],
  release: () => [], feast: () => [measure('special', 'Swallows all it can find', YES)],
  taunt: () => [measure('stance', 'Foes must target it', YES)],
  lure: () => [measure('stance', 'The target must aim at it', YES)],
  hide: () => [measure('stance', 'Cannot be targeted', YES)],
  cover: () => [measure('stance', 'Takes the hits of a teammate', YES)],
  again: () => [measure('tempo', 'One more turn if it falls', YES)],
  anchor: () => [measure('stance', 'Cannot fall', YES)],
};
const measuresIn = (effects: SkillEffect[]): Measure[] => effects.flatMap((effect) => (MEASURES[effect.kind] as (effect: SkillEffect) => Measure[])(effect));
export const measuresOf = ({ effects, cooldown }: Skill): Measure[] => [...measuresIn(effects), measure('tempo', 'Cooldown', String(cooldown))];
