import type { Stats, StoryLine, WeatherId } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';
import type { BossRuleId } from './bosses.js';
import { say } from './cast.js';
import { line, role, swift, type Wanted } from './crews.js';

export type FloorKind = 'normal' | 'elite' | 'boss';
export const ELITE_EVERY = 5;
export const BOSS_EVERY = 10;
export const FOES_PER_FLOOR = 3;

type Point = [floor: number, value: number];
// Straight lines between points, the last one goes on
function along(points: Point[], floor: number): number {
  const at = Math.max(1, points.findIndex(([until]) => until >= floor));
  const [from, to] = floor > points.at(-1)![0] ? [points.at(-2)!, points.at(-1)!] : [points[at - 1]!, points[at]!];
  return from[1] + ((to[1] - from[1]) * (floor - from[0])) / (to[0] - from[0]);
}
const LEVELS: Point[] = [[1, 5], [20, 24], [60, 74], [100, 134], [150, 234]];
const TOUGHNESS: Point[] = [[1, 1], [10, 1.25], [20, 1.7], [40, 2.2], [60, 2.6], [100, 3.1], [130, 3.65]];
const FORCE: Point[] = [[1, 1], [10, 1.18], [20, 1.56], [40, 1.83], [60, 1.97], [100, 2.15], [130, 2.45]];
export const levelOf = (floor: number) => Math.floor(along(LEVELS, floor));
export const toughnessOf = (floor: number) => along(TOUGHNESS, floor);
export const forceOf = (floor: number) => along(FORCE, floor);

export interface Might { hp: number; atk: number; def: number; guard: number }
export const MIGHT: Record<FloorKind, Might> = {
  normal: { hp: 1.12, atk: 0.69, def: 0.85, guard: 3 },
  elite: { hp: 1.45, atk: 0.81, def: 0.92, guard: 4 },
  boss: { hp: 1.05, atk: 0.8, def: 0.9, guard: 3 },
};
export const skillRankOf = (floor: number) => Math.min(5, 1 + Math.floor(floor / 15));
export const tiersOf = (floor: number): [low: number, high: number] => {
  const middle = Math.min(6.5, 2 + floor / 10);
  return [Math.max(1, Math.floor(middle - 1)), Math.min(8, Math.ceil(middle + 1))];
};

export interface Theme { id: string; name: string; text: string; slots: Wanted[] | 'oneElement' | 'manyStatuses'; weather?: WeatherId }
const thrice = (wanted: Wanted): Wanted[] => [wanted, wanted, wanted];

export const THEMES: Theme[] = [
  { id: 'kin', name: 'Family Dinner', text: 'All of one element', slots: 'oneElement' },
  { id: 'sickroom', name: 'The Sickroom', text: 'Three different ailments, at dusk', slots: 'manyStatuses', weather: 'longDusk' },
  { id: 'wall', name: 'Nobody Moves', text: 'Two tankers and a healer', slots: [role('Tanker'), role('Tanker'), role('Support')] },
  { id: 'glass', name: 'All Teeth', text: 'Hits hard, breaks easily', slots: thrice(role('Combat')) },
  { id: 'crew', name: 'A Full Crew', text: 'One of each role', slots: [role('Tanker'), role('Combat'), role('Support')] },
  { id: 'rush', name: 'Late for Something', text: 'Very fast, all three, under a Thunderhead', slots: thrice(swift), weather: 'thunderhead' },
  { id: 'chorus', name: 'The Chorus', text: 'Two supports behind one striker', slots: [role('Combat'), line('filabee', 'kettlewren', 'mopewing', 'halcyora', 'nyamelody', 'trumpetal'), role('Support')] },
  { id: 'bramble', name: 'Mind the Thorns', text: 'Barriers and coats that hit back', slots: thrice(line('brinepup', 'erminkle', 'coilossus', 'kilnadillo', 'cairnlet', 'yaklet', 'briarmour', 'nudibastion', 'wreckluse', 'lampinch', 'floeling', 'glasshush')) },
  { id: 'pack', name: 'The Pack', text: 'They mark and weaken one target', slots: thrice(line('nudibrat', 'lampinch', 'quarrat', 'hollowulf', 'cinderkid', 'borealynx')) },
  { id: 'garden', name: 'The Garden', text: 'Poison and seeds in the Overgrowth', slots: thrice(line('sporrow', 'nudibrat', 'briarmour', 'mangrave', 'nudibastion', 'bogre', 'tonicat', 'trumpetal')), weather: 'overgrowth' },
  { id: 'forge', name: 'Left the Oven On', text: 'Fire and stone in Kiln Heat', slots: thrice(line('cinderkid', 'blazehart', 'kilnadillo', 'kettlewren', 'quarrat', 'cairnlet', 'fizzard', 'tumbleslate')), weather: 'kilnHeat' },
];

// Gentle rules get a sturdier beast
export const ECHOES: Record<BossRuleId, { beast: string; bulk: number }> = {
  tollingBell: { beast: 'Tollgrim', bulk: 1.5 }, creepingSpores: { beast: 'Murkmother', bulk: 1.25 }, forgeCycle: { beast: 'Slagmaw', bulk: 2.1 },
  turningWind: { beast: 'Vanegloria', bulk: 2.3 }, heldTide: { beast: 'Thalassar', bulk: 0.75 },
};
export const ECHO_GUARD = 5;

// Health is a share of max HP
export const REST_AFTER_FLOOR = 0.12;
export const CHECKPOINT_EVERY = 5;
// About what a full climb uses per floor
export const SKIPPED_FLOOR_ROUNDS = 3;
export const startPicks = (startFloor: number) => (startFloor - 1) / CHECKPOINT_EVERY;
// Stands in for the boons of skipped floors
const KIT = ['lungs', 'whetstone', 'barnacle', 'breeze'];
export const startKit = (startFloor: number): string[] => KIT.flatMap((id) => Array<string>(Math.floor((startFloor - 1) / 10)).fill(id));

export type Gain = keyof Stats | 'guard' | 'rank' | 'rest' | 'heal' | 'wake' | 'resolve';
export type Gains = Partial<Record<Gain, number>>;
export interface Boon {
  id: string; name: string; group: 'care' | 'might' | 'bargain'; limit?: number;
  // Mourning counts only while somebody is down
  scope: 'now' | 'team' | 'leader' | 'mourning' | 'foes';
  // Percents for the first copy, except Guard and rank
  gains: Gains;
  text: (gains: Gains) => string;
}
const LABELS: Partial<Record<Gain, string>> = { hp: 'Max HP', atk: 'Attack', def: 'Defence', spd: 'Speed' };
const signed = (value: number) => (value < 0 ? `${value}%` : `+${value}%`);
const listed = (gains: Gains) =>
  (Object.entries(gains) as [Gain, number][]).map(([key, value]) => `${LABELS[key]} ${signed(value)}`).join(', ');

export const BOONS: Boon[] = [
  { id: 'blanket', name: 'Dry Blankets', group: 'care', scope: 'now', gains: { heal: 40 }, text: ({ heal }) => `Standing members recover ${heal}% HP now` },
  { id: 'salts', name: 'Smelling Salts', group: 'care', scope: 'now', gains: { wake: 50 }, text: ({ wake }) => `Fainted members wake with ${wake}% HP` },
  { id: 'pockets', name: 'Steady Voice', group: 'care', scope: 'team', limit: 2, gains: { resolve: 1 }, text: ({ resolve }) => `You start each battle with ${resolve} more Resolve` },
  { id: 'stove', name: 'Pocket Stove', group: 'care', scope: 'team', gains: { rest: 6 }, limit: 3, text: ({ rest }) => `Recover ${rest}% more HP after every floor` },
  { id: 'lungs', name: 'Deep Lungs', group: 'care', scope: 'team', gains: { hp: 13 }, text: listed },
  { id: 'whetstone', name: 'Whetstone', group: 'might', scope: 'team', gains: { atk: 9 }, text: listed },
  { id: 'barnacle', name: 'Barnacle Coat', group: 'might', scope: 'team', gains: { def: 14 }, text: listed },
  { id: 'breeze', name: 'Stolen Breeze', group: 'might', scope: 'team', gains: { spd: 12, atk: 4 }, text: listed },
  { id: 'keel', name: 'Iron Keel', group: 'might', scope: 'team', gains: { guard: 1 }, limit: 2, text: ({ guard }) => `Your team has ${guard} more Guard` },
  { id: 'practice', name: 'Long Practice', group: 'might', scope: 'team', gains: { rank: 1 }, limit: 3, text: ({ rank }) => `All skills act ${rank} ${rank === 1 ? 'rank' : 'ranks'} higher` },
  { id: 'reckless', name: 'No Railings', group: 'bargain', scope: 'team', gains: { atk: 18, def: -12 }, limit: 4, text: listed },
  { id: 'ballast', name: 'Ballast', group: 'bargain', scope: 'team', gains: { def: 14, hp: 8, spd: -12 }, limit: 4, text: listed },
  { id: 'coat', name: 'Captain\'s Coat', group: 'bargain', scope: 'leader', gains: { atk: 16, hp: 16 }, limit: 3, text: (gains) => `Only your first member: ${listed(gains)}` },
  { id: 'chair', name: 'Empty Chair', group: 'bargain', scope: 'mourning', gains: { atk: 20, def: 20 }, limit: 2, text: (gains) => `While a member is down, the others have ${listed(gains)}` },
  { id: 'hairline', name: 'Hairline Cracks', group: 'bargain', scope: 'foes', gains: { guard: -1 }, limit: 2, text: ({ guard }) => `Elite and boss enemies have ${-guard!} less Guard` },
  { id: 'lowwater', name: 'Low Water', group: 'bargain', scope: 'foes', gains: { hp: -12 }, limit: 3, text: ({ hp }) => `Elite and boss enemies have ${-hp!}% less HP` },
];
const boonsById = new Map(BOONS.map((boon) => [boon.id, boon]));
export function getBoon(id: string): Boon {
  const boon = boonsById.get(id);
  if (!boon) throw new Error(`Unknown boon ${id}`);
  return boon;
}

const FIRST: Record<FloorKind, Amounts> = {
  normal: { draw: 1, reed: 2 }, elite: { draw: 2, shell: 2 }, boss: { draw: 3, shell: 3, pearl: 1, shard: 5 },
};
const EACH_WEEK: Record<FloorKind, Amounts> = {
  normal: { reed: 1, dust: 3 }, elite: { draw: 2, shell: 2, dust: 8 }, boss: { draw: 3, shell: 3, pearl: 1, dust: 18, shard: 2 },
};
export const firstClear = (floor: number, kind: FloorKind): Amounts => ({ ...FIRST[kind], dust: 5 + Math.floor(floor / 5) });
export const seasonClear = (kind: FloorKind): Amounts => ({ ...EACH_WEEK[kind] });
// Lies on the landings
const FOUND: Record<FloorKind, { first: Amounts; weekly: Amounts }> = {
  normal: { first: {}, weekly: {} }, elite: { first: { notes: 1 }, weekly: { notes: 1 } }, boss: { first: { amber: 1, log: 1 }, weekly: { notes: 2 } },
};
export const foundFirst = (kind: FloorKind): Amounts => FOUND[kind].first;
export const foundWeekly = (kind: FloorKind): Amounts => FOUND[kind].weekly;

export const MILESTONES: { floor: number; reward: Amounts; story: StoryLine }[] = [
  { floor: 10, reward: { draw: 5, shell: 4, moon: 1, shard: 10 }, story: say('moth', 'Ten. Most people stop at ten and tell me about their knees.') },
  { floor: 20, reward: { draw: 6, shell: 6, moon: 1, shard: 15 }, story: say('moth', 'Twenty. You can see all five islands from up there. Did you wave?') },
  { floor: 30, reward: { draw: 8, shell: 7, moon: 1, shard: 25 }, story: say('moth', 'Thirty. I had to fetch the ladder to write your name.') },
  { floor: 50, reward: { draw: 10, shell: 8, pearl: 3, moon: 2, shard: 50 }, story: say('moth', 'Fifty. I have never had to write that number before. It looks good.') },
  { floor: 75, reward: { draw: 12, shell: 10, pearl: 4, moon: 2, shard: 80 }, story: say('moth', 'Seventy-five. I am out of white chalk. You get the blue.') },
  { floor: 100, reward: { draw: 15, shell: 11, pearl: 6, moon: 3, shard: 150 }, story: say('moth', 'A hundred. I asked the Spire if there was more. It did not say no.') },
];
const ECHO_LINES: Record<BossRuleId, [string, string]> = {
  tollingBell: ['That was only the sound of a bell. It still counts.', 'My ears are ringing, and I was all the way down here.'],
  creepingSpores: ['Do not scratch. That is all I know about spores.', 'Nettie always asks if its lamps were lit. I say yes. She sleeps better.'],
  forgeCycle: ['The stairs are warm now. I am going to sit on them.', 'Something melted my third best chalk. I think it was you two.'],
  turningWind: ['My hat went up ahead of you. If you see it, it is mine.', 'Orla lent me a gauge to measure that. The wind took the gauge.'],
  heldTide: ['It was made of water that forgot how to fall. You reminded it.', 'I put my ear to the wall after. It sounded like a shell.'],
};
export const mothOn = (rule: BossRuleId, floor: number): StoryLine => say('moth', ECHO_LINES[rule][(floor / BOSS_EVERY) % 2]!);
