import type { BoonView } from '@hollowtide/contracts';
import { BOONS, getBoon, type Boon, type FloorKind, type Gain, type Gains } from '../../content/tower.js';
import type { ExpeditionMember } from '../../db/schema.js';
import { pick, type RngHolder } from '../../engine/rng.js';
import type { UnitSetup } from '../../engine/types.js';

const OFFERS = 3;
const FADE = 0.8;
const SMALLEST = 2;
const FULL_HEALTH = 0.95;
const FLAT: Gain[] = ['guard', 'rank', 'items'];
const GROUPS: Boon['group'][] = ['care', 'might', 'bargain'];

type Climb = { boons: string[]; team: ExpeditionMember[] };
export const countOf = (boons: string[], id: string) => boons.filter((held) => held === id).length;

// Each further copy adds a little less
function grown(first: number, copies: number): number {
  let total = 0;
  for (let i = 0; i < copies; i++) total += Math.max(SMALLEST, Math.round(Math.abs(first) * FADE ** i));
  return Math.sign(first) * total;
}
function gainsOf({ gains }: Boon, from: number, to: number): Gains {
  const between = (key: Gain, first: number) => (FLAT.includes(key) ? first * (to - from) : grown(first, to) - grown(first, from));
  return Object.fromEntries((Object.entries(gains) as [Gain, number][]).map(([key, first]) => [key, between(key, first)]));
}
export function totalOf(boons: string[], scope: Boon['scope']): Record<Gain, number> {
  const total: Record<Gain, number> = { hp: 0, atk: 0, def: 0, spd: 0, guard: 0, rank: 0, rest: 0, heal: 0, wake: 0, items: 0 };
  for (const boon of BOONS.filter((each) => each.scope === scope)) {
    for (const [key, value] of Object.entries(gainsOf(boon, 0, countOf(boons, boon.id))) as [Gain, number][]) total[key] += value;
  }
  return total;
}

function changed(setup: UnitSetup, totals: Record<Gain, number>[]): UnitSetup {
  const sum = (key: Gain) => totals.reduce((total, gains) => total + gains[key], 0);
  const scale = (key: 'hp' | 'atk' | 'def' | 'spd') => Math.max(1, Math.round(setup.stats[key] * (1 + sum(key) / 100)));
  return {
    ...setup, stats: { hp: scale('hp'), atk: scale('atk'), def: scale('def'), spd: scale('spd') }, maxGuard: Math.max(1, (setup.maxGuard ?? 3) + sum('guard')),
    skillRanks: Object.fromEntries(Object.entries(setup.skillRanks).map(([id, rank]) => [id, rank + sum('rank')])),
  };
}
export function blessed(setups: UnitSetup[], boons: string[], leaderId: string, someoneDown: boolean): UnitSetup[] {
  const team = totalOf(boons, 'team');
  return setups.map((setup) => changed(setup, [
    team, ...(setup.creatureId === leaderId ? [totalOf(boons, 'leader')] : []), ...(someoneDown ? [totalOf(boons, 'mourning')] : []),
  ]));
}
export const hindered = (foes: UnitSetup[], boons: string[], kind: FloorKind): UnitSetup[] =>
  kind === 'normal' ? foes : foes.map((foe) => changed(foe, [totalOf(boons, 'foes')]));

export function takeBoon({ boons, team }: Climb, id: string): Climb {
  const { scope, gains: { heal = 0, wake = 0, items } } = getBoon(id);
  const helped = (member: ExpeditionMember): ExpeditionMember => ({
    ...member, health: member.health > 0 ? Math.min(1, member.health + heal / 100) : wake / 100, usedItems: items ? [] : member.usedItems,
  });
  return { boons: [...boons, id], team: scope === 'now' ? team.map(helped) : team };
}

function useful({ scope, gains }: Boon, team: ExpeditionMember[]): boolean {
  if (scope === 'mourning') return team.length > 1;
  if (scope !== 'now') return true;
  if (gains.wake) return team.some(({ health }) => health <= 0);
  if (gains.items) return team.some(({ usedItems }) => usedItems.length > 0);
  return team.some(({ health }) => health > 0 && health < FULL_HEALTH);
}
// One of each group, never the one just taken
export function rollOffers(rng: RngHolder, { boons, team }: Climb): string[] {
  const open = BOONS.filter((boon) => boon.id !== boons.at(-1) && countOf(boons, boon.id) < (boon.limit ?? Infinity) && useful(boon, team));
  const chosen = GROUPS.flatMap((group) => {
    const pool = open.filter((boon) => boon.group === group);
    return pool.length ? [pick(rng, pool)] : [];
  });
  while (chosen.length < OFFERS) chosen.push(pick(rng, open.filter((boon) => !chosen.includes(boon))));
  return chosen.map(({ id }) => id);
}

const viewOf = (boon: Boon, count: number, gains: Gains): BoonView => ({ id: boon.id, name: boon.name, description: boon.text(gains), count });
export const offerViews = (offers: string[], boons: string[]): BoonView[] => offers.map(getBoon).map((boon) => {
  const count = countOf(boons, boon.id);
  return viewOf(boon, count, gainsOf(boon, boon.scope === 'now' ? 0 : count, boon.scope === 'now' ? 1 : count + 1));
});
// Spent boons are no longer worn
export const heldViews = (boons: string[]): BoonView[] => BOONS.filter(({ id, scope }) => scope !== 'now' && boons.includes(id)).map((boon) => {
  const count = countOf(boons, boon.id);
  return viewOf(boon, count, gainsOf(boon, 0, count));
});
