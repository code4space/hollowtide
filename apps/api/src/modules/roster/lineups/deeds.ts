import type { Element, WeatherId } from '@hollowtide/contracts';
import type { SkillEffect } from '../../../content/effects.js';
import { unfolded } from '../../../content/effects.js';
import { leaves, uses, type Cue } from '../../../content/set-up.js';
import type { JobId } from '../../../content/strategies.js';
import { SUMMONS } from '../../../content/summons.js';
import { TRAITS } from '../../../content/traits.js';
import { WEATHERS } from '../../../content/weather.js';
import { gainOf } from '../team.js';
import { damageIn, ULTIMATE_EVERY, type Move, type Reading } from './reading.js';
import type { Sense } from './senses.js';

// An ability at the moment it matters
export interface Deed { name: string; by: 'skill' | 'ultimate' | 'trait'; sense: Sense; effect: SkillEffect | null }

export const JOB_SENSES: Record<JobId, Sense[]> = {
  front: ['draw', 'shield', 'armour', 'weaken', 'heal'], healer: ['heal', 'shield'], hitter: ['strike', 'sweep'], opener: ['strike', 'sweep'], helper: ['spur', 'tempo', 'open', 'weaken'],
  grinder: ['lasting', 'armour', 'strike'], starter: ['lasting', 'weaken', 'hold', 'open'], closer: ['strike'], caller: ['sky'], lover: ['strike', 'sweep'],
  jailer: ['hold', 'weaken'], weakener: ['weaken', 'open', 'hold'], drummer: ['momentum', 'tempo'], soloist: ['strike', 'heal'], keeper: ['heal', 'shield', 'draw', 'armour'], breaker: ['crack', 'strike'],
};
const NOTICED = 0.01;
const skillsOf = ({ moves }: Reading) => moves.slice(0, -1);

type Depth = Deed['by'];
function mostOf(reading: Reading, sense: Sense, from: Depth[]): Deed | null {
  const deeds: [Deed, number][] = [
    ...skillsOf(reading).map(({ name, worth, by, rate }): [Deed, number] => [{ name, by: 'skill', sense, effect: by[sense] ?? null }, (worth[sense] ?? 0) * rate]),
    [{ name: reading.ultimate.name, by: 'ultimate', sense, effect: reading.ultimate.by[sense] ?? null }, (reading.ultimate.worth[sense] ?? 0) / ULTIMATE_EVERY],
    [{ name: TRAITS[reading.setup.kit].name, by: 'trait', sense, effect: null }, reading.trait[sense] ?? 0],
  ];
  const [deed, amount] = deeds.reduce<[Deed | null, number]>((best, each) => (from.includes(each[0].by) && each[1] > best[1] ? each : best), [null, NOTICED]);
  return amount > NOTICED ? deed : null;
}
const strongest = (moves: Move[]) => moves.reduce((best, move) => (damageIn(move.worth) > damageIn(best.worth) ? move : best));
// Always some ability, the fitting one if there is one
export function deedFor(reading: Reading, senses: Sense[], from: Depth[] = ['skill', 'ultimate', 'trait']): Deed {
  for (const sense of senses) { const deed = mostOf(reading, sense, from); if (deed) return deed; }
  const { name, by } = strongest(skillsOf(reading));
  return { name, by: 'skill', sense: 'strike', effect: by.strike ?? null };
}
// One that somebody can use in any round, or an ultimate where it is all there is
export function moveFor(reading: Reading, senses: Sense[]): string {
  const deed = deedFor(reading, senses, ['skill']);
  return (senses.includes(deed.sense) ? deed : deedFor(reading, senses, ['skill', 'ultimate'])).name;
}

const usedOften = (moves: Reading['moves']) => moves.reduce<Reading['moves'][number] | null>((best, move) => (!best || move.rate > best.rate ? move : best), null);
export function leaverOf(reading: Reading, cue: Cue): string {
  const { name, rules } = TRAITS[reading.setup.kit];
  return usedOften(skillsOf(reading).filter(({ effects }) => unfolded(effects).some(leaves(cue))))?.name ?? (rules.brands?.status === cue ? name : reading.ultimate.name);
}
// Null when only a plain attack does it
export function strikerIn({ moves }: Reading, elements: readonly Element[]): string | null {
  const fitting = moves.slice(0, -1).filter(({ element, worth, rate }) => rate > 0 && damageIn(worth) > 0 && elements.includes(element));
  return fitting.length ? strongest(fitting).name : null;
}
export function takerOf(reading: Reading, cue: Cue): string {
  return skillsOf(reading).find(({ effects }) => unfolded(effects).some(uses(cue)))?.name ?? gainOf(cue, reading.setup)?.name ?? TRAITS[reading.setup.kit].name;
}
const waits = (effect: SkillEffect) => effect.kind === 'hit' && (effect.bonus?.when === 'drawn' || Boolean(effect.ignoresIfDrawn));
export const waiterOf = (reading: Reading) => skillsOf(reading).find(({ effects }) => unfolded(effects).some(waits))?.name ?? TRAITS[reading.setup.kit].name;
export const callerOf = (reading: Reading, id: WeatherId) =>
  [...skillsOf(reading), reading.ultimate].find(({ effects }) => unfolded(effects).some((effect) => effect.kind === 'weather' && effect.id === id))?.name ?? reading.ultimate.name;

// The most fitting words first, {a} is the ability and {n} whoever has it
const SAYINGS: Record<string, string[]> = {
  'hit:foes': ['{a} hits all of them at once', '{a} leaves nobody out'],
  volley: ['{a} lands all over the other side', '{a} is a whole handful of hits'],
  assist: ['{a} brings the others along on every swing'],
  fuse: ['{a} sits on a foe until it goes off'],
  later: ['{a} goes off a turn late, and hard'],
  douse: ['{a} puts out a burn and hurts with what is left of it'],
  ripen: ['{a} makes slow trouble hurt all at once'],
  'status:burn': ['{a} leaves them burning', '{a} burns on after the turn is over'],
  'status:poison': ['{a} leaves poison that does the work', '{a} poisons, and then there is no hurry'],
  'status:sleep': ['{a} puts a foe to sleep', '{a} is how the worst of them ends up asleep'],
  'status:shock': ['{a} makes a foe lose its turn now and then'],
  'status:chill': ['{a} chills a foe, and it gets slow'],
  'spread:poison': ['{a} carries the poison from one foe to the rest'],
  seeded: ['{a} drains a foe into whoever needs it'],
  'thorns:team': ['{a} makes every hit on the three cost something'], thorns: ['{a} makes it hurt to hit {n}'],
  counter: ['{a} answers every hit on {n}'],
  summon: ['{a} calls {s}, and it stays for a while'],
  chip: ['{a} takes a piece of the Guard'],
  marked: ['{a} lights up a foe, and everybody hits it harder'], glare: ['{a} marks whoever dares to hit this crew'],
  defDown: ['{a} leaves a foe with less to hide behind'],
  strip: ['{a} washes away what protects them'], steal: ['{a} takes what they were proud of'],
  'heal:team': ['{a} mends everybody at once', '{a} leaves nobody behind'], heal: ['{a} puts one friend back together', '{a} lifts whoever is lowest'],
  restore: ['{a} gives back what was only just lost'], 'restore:team': ['{a} undoes a bad round for everybody'],
  regen: ['{a} mends a little every turn, without being asked'], revive: ['{a} can lift somebody who has fallen'],
  tie: ['{a} ties two friends together, so one heal helps both'], pass: ['{a} hands everything bad to a foe'], cure: ['{a} clears away what is bad'],
  'barrier:team': ['{a} puts a barrier around all three'], 'barrier:target': ['{a} puts a barrier around a friend'], barrier: ['{a} keeps {n} behind a barrier'],
  give: ['{a} raises a barrier and gives it away'], glass: ['{a} takes a share of every hit on the crew'],
  guarded: ['{a} takes the edge off their hits'], linked: ['{a} splits every hit between the three'], threads: ['{a} catches part of every hit and gives it back'],
  mirror: ['{a} sends the next hit back where it came from'], evasion: ['{a} makes this crew hard to hit'], defUp: ['{a} makes this crew harder to hurt'],
  mend: ['{a} puts Guard back where it broke'], anchor: ['{a} lets nobody fall just yet'],
  taunt: ['{a} makes every foe look at {n}', 'with {a}, the foes have eyes for {n} only'], cover: ['{a} takes the hits meant for a friend'], lure: ['{a} keeps one foe busy with {n}'],
  hide: ['{a} lets {n} slip out of sight'],
  delay: ['{a} sends a foe to the back of the line'], muffled: ['{a} leaves a foe without its skills'],
  atkDown: ['{a} takes the strength out of their hits'], spdDown: ['{a} slows them down'], smitten: ['{a} makes a foe forget what it was angry about'], withered: ['{a} spoils their healing'],
  'atkUp:team': ['{a} makes all three hit harder'], atkUp: ['{a} makes a friend hit much harder'], 'ready:team': ['{a} readies everybody for one good hit'], ready: ['{a} readies a friend for one good hit'],
  encore: ['{a} lets the others do it all again'],
  'hurry:team': ['{a} sends the others ahead at once'], hurry: ['{a} gives a friend its turn right away'], refresh: ['{a} has the others ready again sooner'], spdUp: ['{a} puts a wind behind this crew'],
  momentum: ['{a} fills the bar'], sap: ['{a} empties the bar of the other side'],
  weather: ['{a} brings {w}'],
  // For whatever has no words of its own
  strike: ['{a} is where the damage comes from', '{a} hits one foe, and means it', '{a} does not need to be said twice', '{a} leaves a dent in anybody', 'Most of the damage here is {a}', '{a} is not subtle, and does not have to be'],
  sweep: ['{a} reaches all of them'], lasting: ['{a} goes on hurting after the turn is over'], crack: ['{a} goes straight at the Guard', '{a} cracks a Guard faster than most'],
  open: ['{a} opens them up for the others'], heal_: ['{a} mends the others'], shield: ['{a} keeps harm off the crew'], draw: ['{a} draws the hits to {n}'], armour: ['{a} keeps {n} standing', '{n} is hard to move, thanks to {a}'],
  hold: ['{a} takes a turn away from a foe'], weaken: ['{a} makes their hits weaker'], spur: ['{a} makes the others stronger'], tempo: ['{a} gives the others more turns'], sky: ['{a} turns the sky'],
};
function keysOf({ effect, sense }: Deed): string[] {
  const own = `${sense === 'heal' ? 'heal_' : sense}`;
  if (!effect || sense === 'crack') return [own];
  const what = effect.kind === 'condition' ? effect.id : effect.kind === 'status' || effect.kind === 'spread' ? `${effect.kind}:${effect.status}` : effect.kind;
  return ['to' in effect && effect.to ? `${what}:${effect.to}` : what, what, own];
}
export const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

// Each lineup begins somewhere else
const turned = (words: string[], by: number) => words.map((_, i) => words[(i + by) % words.length]!);
// Never the same words twice for one team
export function speaker(start = 0) {
  const said = new Set<string>();
  return (deed: Deed, name: string): string => {
    const { effect } = deed;
    if (deed.by === 'trait') return `${deed.name}: ${traitText(deed.name)}`;
    const options = keysOf(deed).flatMap((key) => turned(SAYINGS[key] ?? [], start));
    const saying = options.find((each) => !said.has(each)) ?? options[0]!;
    said.add(saying);
    const summoned = effect?.kind === 'summon' ? SUMMONS[effect.id].name : 'a helper';
    const weather = effect?.kind === 'weather' && effect.id ? WEATHERS[effect.id].name : 'clear air';
    return `${capital(saying.replace('{a}', deed.name).replace('{n}', name).replace('{s}', /^(a|an|the|old) /i.test(summoned) ? summoned : `a ${summoned}`).replace('{w}', weather))}.`;
  };
}
const TRAIT_TEXTS = new Map(Object.values(TRAITS).map(({ name, description }) => [name, description]));
const traitText = (name: string) => `${TRAIT_TEXTS.get(name)!}.`;
