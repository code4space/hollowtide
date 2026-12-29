import type { ConditionId } from '@hollowtide/contracts';
import { CONDITIONS } from './conditions.js';
import type { EffectKind, PerFoe, SkillEffect } from './effects.js';
import { SUMMONS } from './summons.js';

export type EffectOf<K extends EffectKind> = Extract<SkillEffect, { kind: K }>;

// Beyond this a chance means nothing
const MOST: Partial<Record<ConditionId, number>> = { evasion: 0.75, cinders: 1, static: 1, cloak: 1, toxin: 1, glare: 1 };
const sure = (chance: number) => Math.min(1, chance);
const each = (perFoe: PerFoe | undefined, by: number) => (perFoe ? { perFoe: { ...perFoe, by: perFoe.by * by } } : {});
const asIs = <E>(effect: E) => effect;

// What grows with training, for every kind of effect. A new kind has to say so here
const GROWS: { [K in EffectKind]: (effect: EffectOf<K>, by: number) => EffectOf<K> } = {
  hit: (effect, by) => ({ ...effect, power: effect.power * by, side: (effect.side ?? 1) * by }),
  volley: (effect, by) => ({ ...effect, power: effect.power * by }),
  assist: (effect, by) => ({ ...effect, power: effect.power * by, ifMarked: effect.ifMarked * by }),
  muster: (effect, by) => ({ ...effect, power: effect.power * by }),
  douse: (effect, by) => ({ ...effect, power: effect.power * by }),
  storm: (effect, by) => ({ ...effect, power: effect.power * by }),
  crush: (effect, by) => ({ ...effect, share: effect.share * by }),
  ripen: (effect, by) => ({ ...effect, boost: (effect.boost ?? 1) * by }),
  status: (effect, by) => ({ ...effect, chance: sure(effect.chance * by) }),
  condition: (effect, by) => ({ ...effect, amount: Math.min(MOST[effect.id] ?? Infinity, (effect.amount ?? CONDITIONS[effect.id].amount) * by) }),
  heal: (effect, by) => ({ ...effect, share: effect.share * by, ...each(effect.perFoe, by), ...(effect.perHeld && { perHeld: effect.perHeld * by }), ...(effect.perStack && { perStack: { ...effect.perStack, by: effect.perStack.by * by } }) }),
  repay: (effect, by) => ({ ...effect, share: effect.share * by }),
  restore: (effect, by) => ({ ...effect, share: effect.share * by }),
  revive: (effect, by) => ({ ...effect, share: sure(effect.share * by), otherwise: strengthened(effect.otherwise, by) }),
  barrier: (effect, by) => ({ ...effect, scale: effect.scale * by }),
  give: (effect, by) => ({ ...effect, scale: effect.scale * by }),
  glass: (effect, by) => ({ ...effect, scale: effect.scale * by }),
  // The whole stored hit grows, also one that only waits to be critical
  ready: (effect, by) => ({ ...effect, power: (1 + (effect.power ?? 0)) * by - 1 }),
  momentum: (effect, by) => ({ ...effect, amount: Math.round(effect.amount * by) }),
  sap: (effect, by) => ({ ...effect, amount: Math.round(effect.amount * by) }),
  // Stored Momentum grows, counted things do not
  gather: (effect, by) => (effect.id === 'battery' ? { ...effect, by: Math.round(effect.by * by) } : effect),
  summon: (effect, by) => ({ ...effect, boost: (effect.boost ?? 1) * by }),
  encore: (effect, by) => ({ ...effect, share: effect.share * by }),
  later: (effect, by) => ({ ...effect, effects: strengthened(effect.effects, by) }),
  snuff: (effect, by) => ({ ...effect, gives: strengthened(effect.gives, by) }),
  mishap: (effect, by) => ({ ...effect, ways: strengthened(effect.ways, by) }),
  spend: asIs, bury: asIs, nap: asIs, discharge: asIs,
  recoil: asIs, spread: asIs, pass: asIs, tie: asIs, mend: asIs, cure: asIs, strip: asIs, steal: asIs, devour: asIs, swallow: asIs, release: asIs, roll: asIs,
  refresh: asIs, hurry: asIs, delay: asIs, weather: asIs, taunt: asIs, lure: asIs, hide: asIs, cover: asIs, feast: asIs, again: asIs, chip: asIs, anchor: asIs,
};
export function strengthened(effects: SkillEffect[], by: number): SkillEffect[] {
  return effects.map((effect) => (GROWS[effect.kind] as (effect: SkillEffect, by: number) => SkillEffect)(effect, by));
}

// What a summon does each round belongs to the ability
export const withSummoned = (effects: SkillEffect[]): SkillEffect[] =>
  effects.flatMap((effect) => (effect.kind === 'summon' ? [effect, ...strengthened(SUMMONS[effect.id].effects, effect.boost ?? 1)] : [effect]));

type Told = [was: number, now: number];
interface Numbers { shares: Told[]; amounts: Told[]; turns: Told[] }
// The same number on both sides, in the order the effects have
function pairs(before: object, after: object, numbers: Numbers): Numbers {
  const plain = 'kind' in before && ['momentum', 'sap', 'gather'].includes(String(before.kind));
  for (const [key, was] of Object.entries(before)) {
    const now: unknown = (after as Record<string, unknown>)[key];
    if (typeof was === 'number' && typeof now === 'number') numbers[key === 'turns' ? 'turns' : plain ? 'amounts' : 'shares'].push([was, now]);
    else if (was && now && typeof was === 'object' && typeof now === 'object') pairs(was, now, numbers);
  }
  return numbers;
}
// Two alike are told one after another, the last one again
function teller(told: Told[], round: (value: number) => number) {
  const waiting = new Map<number, number[]>();
  for (const [was, now] of told) waiting.set(round(was), [...(waiting.get(round(was)) ?? []), round(now)]);
  return (was: number): number => {
    const next = waiting.get(was);
    if (!next?.length) return was;
    return next.length > 1 ? next.shift()! : next[0]!;
  };
}
const inPercent = (share: number) => Math.round(share * 100);
// Words that hide a number, and the number
const SPELLED = [['deals double damage', 'is 100% harder'], ['gets half as much from healing', 'gets 50% less from healing'], ['the whole next hit goes back', '100% of the next hit goes back']] as const;
const spelledOut = (text: string) => SPELLED.reduce((words, [hidden, plain]) => words.replace(hidden, plain), text);
const articles = (text: string) => text.replace(/\b([Aa])n? (?=(\d+)%)/g, (_, a: string, n: string) => `${a}${/^(8|11$|18$)/.test(n) ? 'n' : ''} `);
// The same words with the numbers of now
export function retold(text: string, before: SkillEffect[], after: SkillEffect[]): string {
  const { shares, amounts, turns } = pairs(withSummoned(strengthened(before, 1)), withSummoned(after), { shares: [], amounts: [], turns: [] });
  const [share, amount, turn] = [teller(shares, inPercent), teller(amounts, Math.round), teller(turns, Math.round)];
  return articles(spelledOut(text).replace(/(\d+)%/g, (_, was: string) => `${share(Number(was))}%`)
    .replace(/(\d+) Momentum/g, (_, was: string) => `${amount(Number(was))} Momentum`)
    .replace(/for (\d+) turns?/g, (_, was: string) => { const now = turn(Number(was)); return `for ${now} ${now === 1 ? 'turn' : 'turns'}`; }));
}
