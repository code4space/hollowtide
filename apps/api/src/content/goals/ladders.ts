import type { GoalTopic } from '@hollowtide/contracts';
import type { Amounts } from '../../economy/ledger.js';
import { CLOSE, SOULBOUND } from '../affinity.js';
import type { Goal, Measure } from '../goals.js';
import type { TitleId } from '../titles.js';

const PURSES: Record<GoalTopic, [Amounts, Amounts, Amounts, Amounts]> = {
  combat: [
    { reed: 3, dust: 20 }, { draw: 2, shell: 2, dust: 40, shard: 5 }, { draw: 4, shell: 3, pearl: 1, dust: 80, shard: 10 }, { draw: 6, shell: 3, pearl: 3, dust: 140, shard: 20 },
  ],
  explore: [
    { draw: 1, reed: 3, dust: 20 }, { draw: 3, shell: 3, dust: 40 }, { draw: 5, shell: 3, pearl: 2, dust: 70, shard: 10 }, { draw: 7, shell: 4, pearl: 3, dust: 120, shard: 20 },
  ],
  collect: [
    { draw: 1, reed: 3, dust: 25 }, { draw: 2, shell: 2, dust: 40, shard: 10 }, { draw: 4, shell: 2, pearl: 2, dust: 80, shard: 20 }, { draw: 6, shell: 3, pearl: 4, dust: 150, shard: 45 },
  ],
  bond: [
    { plum: 3, ribbon: 2, dust: 20 }, { draw: 2, nut: 3, marble: 2, dust: 40 }, { draw: 3, shell: 2, pearl: 1, posy: 3, dust: 80 }, { draw: 5, shell: 3, pearl: 3, posy: 5, dust: 140 },
  ],
  raise: [
    { dust: 40, notes: 2 }, { draw: 2, dust: 60, notes: 3 }, { draw: 3, shell: 2, dust: 100, log: 1 }, { draw: 5, pearl: 2, dust: 160, log: 2, amber: 1 },
  ],
  tower: [
    { reed: 3, dust: 20 }, { draw: 3, shell: 2, dust: 40 }, { draw: 4, shell: 3, pearl: 1, dust: 80, shard: 10 }, { draw: 6, shell: 3, pearl: 3, dust: 130, shard: 25 },
  ],
};

interface Ladder {
  id: string; topic: GoalTopic; title: string; text: (target: string) => string; measure: Measure; targets: number[]; titleReward?: TitleId; lastExtra?: Amounts; opensAfter?: string;
}
const LADDER_LIST: Ladder[] = [
  {
    id: 'wins', topic: 'combat', title: 'Still Standing', measure: 'battlesWon', targets: [10, 50, 200, 500],
    text: (n) => `Win ${n} battles. Sitting down between them is allowed.`, titleReward: 'mostly-undefeated', lastExtra: { moon: 1 },
  },
  {
    id: 'guards', topic: 'combat', title: 'Knock, Knock', measure: 'guardsBroken', targets: [10, 75, 300],
    text: (n) => `Break ${n} guards.`, titleReward: 'professional-knocker',
  },
  {
    id: 'finishers', topic: 'combat', title: 'One Last Thing', measure: 'finishers', targets: [5, 40, 150],
    text: (n) => `Use ${n} ultimates.`, titleReward: 'dramatic-exit',
  },
  {
    id: 'clean', topic: 'combat', title: 'Count Them Back In', measure: 'cleanWins', targets: [5, 40, 150],
    text: (n) => `Win ${n} battles with nobody fainting.`, titleReward: 'nobody-left-behind',
  },
  {
    id: 'stakes', topic: 'combat', title: 'A Terrible Idea', measure: 'highStakesWon', targets: [2, 10, 30],
    text: (n) => `Win ${n} High Stakes battles. You can always say no.`, titleReward: 'should-know-better',
  },
  {
    id: 'soup', topic: 'combat', title: 'Eat Something', measure: 'healed', targets: [1000, 10_000, 60_000],
    text: (n) => `Restore ${n} HP to your team in battle.`, titleReward: 'soup-and-blankets',
  },
  {
    id: 'places', topic: 'explore', title: 'Sand in Both Boots', measure: 'placesCleared', targets: [10, 60, 250],
    text: (n) => `Clear ${n} places on the islands. Old ground counts.`, titleReward: 'ferry-regular',
  },
  {
    id: 'secrets', topic: 'explore', title: 'Not on the Map', measure: ({ secrets }) => secrets, targets: [1, 3, 5],
    text: (n) => `Hidden places to reach, over all the islands: ${n}.`, titleReward: 'nosy-by-nature', lastExtra: { moon: 1 },
  },
  {
    id: 'rivals', topic: 'explore', title: 'Same Time Tomorrow', measure: 'rivalsBeaten', targets: [2, 8, 25],
    text: (n) => `Beat Juno ${n} times. She is counting too, and gets a different number.`, titleReward: 'junos-headache',
  },
  {
    id: 'reactions', topic: 'combat', title: 'One Thing Leads to Another', measure: 'reactions', targets: [10, 80, 300],
    text: (n) => `Set off ${n} reactions. Stand back a little.`,
  },
  {
    id: 'winners', topic: 'combat', title: 'Everybody Gets a Turn', measure: ({ winners }) => winners.length, targets: [6, 18, 40],
    text: (n) => `Win a battle with this many different kinds of driftkin: ${n}. The bench is cold.`, titleReward: 'picks-no-favourites',
  },
  {
    id: 'no-support', topic: 'combat', title: 'Nobody Brought Soup', measure: 'noSupportWins', targets: [1, 10, 40],
    text: (n) => `Battles to win with three Familiars and no Support among them: ${n}.`, titleReward: 'walks-it-off',
  },
  {
    id: 'one-element', topic: 'combat', title: 'All of One Colour', measure: 'oneElementWins', targets: [1, 10, 40],
    text: (n) => `Battles to win with three Familiars that share an element: ${n}.`, titleReward: 'all-one-colour',
  },
  {
    id: 'natures', topic: 'combat', title: 'Three Opinions', measure: 'threeNaturesWins', targets: [3, 25, 90],
    text: (n) => `Win ${n} battles with three Familiars of three different natures. They will talk all the way home.`,
  },
  {
    id: 'chains', topic: 'combat', title: 'And Then the Shelf', measure: 'chainRounds', targets: [2, 15, 60],
    text: (n) => `Rounds in which you set off 2 reactions: ${n}. Stand back twice.`,
  },
  {
    id: 'all-broken', topic: 'combat', title: 'Not One Plate Left', measure: 'allBroken', targets: [1, 8, 30],
    text: (n) => `Times to have every foe Broken at once, two at least: ${n}.`,
  },
  {
    id: 'habits', topic: 'combat', title: 'They Always Do That', measure: 'habitsAnswered', targets: [5, 40, 150],
    text: (n) => `Answer the habits of your foes ${n} times: silence a Ringleader, cool a Hothead, spill a Hoarder.`, titleReward: 'knows-their-type',
  },
  {
    id: 'wardens', topic: 'explore', title: 'Back for Another Look', measure: 'wardensBeaten', targets: [2, 8, 25],
    text: (n) => `Beat Wardens ${n} times. They have asked for the practice.`,
  },
  {
    id: 'kin', topic: 'collect', title: 'The Almanac Grows', measure: ({ kin }) => kin.length, targets: [5, 15, 30, 60],
    text: (n) => `Befriend ${n} kinds of driftkin.`, titleReward: 'knows-every-name', lastExtra: { moon: 2 },
  },
  {
    id: 'stars', topic: 'collect', title: 'Worth the Wait', measure: 'starsGained', targets: [3, 15, 60],
    text: (n) => `Gain ${n} stars, from old friends or from shards.`, lastExtra: { moon: 1 },
  },
  {
    id: 'evolve', topic: 'collect', title: 'They Grow So Fast', measure: 'evolved', targets: [2, 8, 20],
    text: (n) => `Evolve driftkin ${n} times.`, titleReward: 'remembers-them-small',
  },
  {
    id: 'trusted', topic: 'collect', title: 'Known by Heart', measure: ({ kin, knowledge }) => kin.filter((species) => knowledge(species) >= 3).length, targets: [3, 12, 30],
    text: (n) => `Become Trusted with ${n} kinds of driftkin. The Almanac keeps count.`,
  },
  {
    id: 'skills', topic: 'collect', title: 'The Same Thing, Better', measure: 'skillsRaised', targets: [5, 30, 100],
    text: (n) => `Raise skills ${n} times.`,
  },
  {
    id: 'wishes', topic: 'bond', title: 'Three a Day', measure: 'wishesGranted', targets: [5, 40, 150],
    text: (n) => `Grant ${n} wishes of your Familiars.`,
  },
  {
    id: 'close', topic: 'bond', title: 'Good Company', measure: ({ bonds }) => bonds(CLOSE), targets: [1, 5, 15],
    text: (n) => `Become Close with this many Familiars: ${n}.`, titleReward: 'good-company',
  },
  {
    id: 'soulbound', topic: 'bond', title: 'Two of a Kind', measure: ({ bonds }) => bonds(SOULBOUND), targets: [1, 3, 10],
    text: (n) => `Become Soulbound with this many Familiars: ${n}.`, titleReward: 'spoken-for', lastExtra: { moon: 1 },
  },
  {
    id: 'errands', topic: 'bond', title: 'Anything You Need', measure: 'errandsDone', targets: [1, 5, 15],
    text: (n) => `Finish this many errands for your Familiars: ${n}.`,
  },
  {
    id: 'raised', topic: 'raise', title: 'I Knew You When', measure: ({ raised }) => raised, targets: [1, 4, 10], lastExtra: { amber: 1 },
    text: (n) => `Familiars to raise all the way to their last form: ${n}. Luck does not count. Luck never got up at night.`,
  },
  {
    id: 'mastery', topic: 'raise', title: 'Runs in the Family', measure: ({ mastery }) => mastery, targets: [3, 12, 30, 60],
    text: (n) => `Mastery ranks to reach, all families together: ${n}. Echoes do it, wherever they come from.`,
  },
  {
    id: 'trials', topic: 'raise', title: 'Face to Face', measure: 'trialsPassed', targets: [1, 4, 10], lastExtra: { amber: 1 }, opensAfter: 'story-lanternmire-warden',
    text: (n) => `Trials to pass with the vow kept: ${n}. The reflection has all the time in the world.`,
  },
  {
    id: 'mill', topic: 'raise', title: 'Round and Round', measure: 'millShifts', targets: [3, 20, 75], opensAfter: 'story-lanternmire-camp',
    text: (n) => `Whole shifts to finish at the Tide Mill: ${n}. The wheel does not count. You do.`,
  },
  {
    id: 'climb', topic: 'tower', title: 'How High Is That?', measure: ({ towerBest }) => towerBest, targets: [5, 15, 25, 40],
    text: (n) => `Beat floor ${n} of the Tower.`, titleReward: 'allergic-to-stairs',
  },
  {
    id: 'floors', topic: 'tower', title: 'Stairs Again', measure: 'towerFloors', targets: [10, 75, 300],
    text: (n) => `Beat ${n} Tower floors in all. Moth has bought more chalk.`,
  },
];

const stepId = (ladder: string, at: number) => `ladder-${ladder}-${at}`;
const stepsOf = ({ id, topic, title, text, measure, targets, titleReward, lastExtra, opensAfter }: Ladder): Goal[] => targets.map((target, i) => {
  const [at, of] = [i + 1, targets.length];
  const last = at === of;
  return {
    id: stepId(id, at), kind: 'achievement', topic, title, text: text(target.toLocaleString('en-US')), target, measure, step: { at, of },
    reward: { ...PURSES[topic][i], ...(last ? lastExtra : {}) },
    needs: i ? stepId(id, i) : opensAfter, titleReward: last ? titleReward : undefined,
  };
});
export const LADDERS: Goal[] = LADDER_LIST.flatMap(stepsOf);
