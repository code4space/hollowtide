import type { GoalKind } from '@hollowtide/contracts';
import type { Goal } from '../goals.js';

const every = (kind: GoalKind, goals: Omit<Goal, 'kind'>[]): Goal[] => goals.map((goal) => ({ ...goal, kind }));

// One a day
export const DAILY_EASY = every('daily', [
  {
    id: 'daily-draw', topic: 'collect', title: 'What the Water Left', measure: 'draws', target: 2,
    text: 'Search the shore 2 times. The shore is never quite empty.', reward: { reed: 4, dust: 20 },
  },
  {
    id: 'daily-friend', topic: 'collect', title: 'One More at the Table', measure: 'befriended', target: 1,
    text: 'Befriend 1 driftkin. One you already know is fine, they talk to each other.', reward: { draw: 1, reed: 2, dust: 15 },
  },
  {
    id: 'daily-shield', topic: 'combat', title: 'Behind Me', measure: 'shielded', target: 150,
    text: 'Raise barriers worth 150 in battle. Guard counts.', reward: { draw: 1, reed: 2, dust: 15 },
  },
]);
// Two a day
export const DAILY = every('daily', [
  {
    id: 'daily-wins', topic: 'combat', title: 'Three Good Rounds', measure: 'battlesWon', target: 3,
    text: 'Win 3 battles, anywhere you like.', reward: { draw: 2, shell: 1, dust: 20 },
  },
  {
    id: 'daily-weakness', topic: 'combat', title: 'The Soft Spot', measure: 'weaknessHits', target: 4,
    text: 'Land 4 hits with an element your foe is weak to.', reward: { draw: 1, shell: 1, dust: 20 },
  },
  {
    id: 'daily-clean', topic: 'combat', title: 'Everybody Walks Home', measure: 'cleanWins', target: 2,
    text: 'Win 2 battles with nobody fainting.', reward: { draw: 1, shell: 1, dust: 20 },
  },
  {
    id: 'daily-places', topic: 'explore', title: 'A Walk Before Supper', measure: 'placesCleared', target: 3,
    text: 'Clear 3 places on any island. Old ground counts.', reward: { draw: 2, reed: 3, dust: 20 },
  },
  {
    id: 'daily-camp', topic: 'explore', title: 'Put the Kettle On', measure: 'campsReached', target: 1,
    text: 'Reach 1 camp on an expedition. Somebody left the stove warm.', reward: { draw: 2, shell: 1, dust: 10 },
  },
  {
    id: 'daily-choice', topic: 'explore', title: 'Left, Probably', measure: 'choicesMade', target: 1,
    text: 'Come to 1 event on the road, and make up your mind.', reward: { draw: 1, reed: 2, dust: 15, shard: 5 },
  },
  {
    id: 'daily-wish', topic: 'bond', title: 'If You Insist', measure: 'wishesGranted', target: 2,
    text: 'Grant 2 wishes. Your Familiars have a list.', reward: { draw: 1, reed: 2, dust: 15, posy: 1 },
  },
  {
    id: 'daily-search', topic: 'bond', title: 'Turned Over Every Stone', measure: 'spotsSearched', target: 3,
    text: 'Search 3 spots in the Cove.', reward: { draw: 1, reed: 2, dust: 15, plum: 1, nut: 1 },
  },
  {
    id: 'daily-skill', topic: 'collect', title: 'Again, With Feeling', measure: 'skillsRaised', target: 1,
    text: 'Raise any skill by 1 rank. This one pays for its own dust.', reward: { shell: 1, dust: 50 },
  },
]);

// One a week, with a Moon Charm and Deep Amber
export const WEEKLY_BIG = every('weekly', [
  {
    id: 'weekly-wins', topic: 'combat', title: 'A Busy Week at the Harbour', measure: 'battlesWon', target: 15,
    text: 'Win 15 battles this week, anywhere you like.', reward: { draw: 3, shell: 1, moon: 1, amber: 1, log: 1, dust: 30 },
  },
  {
    id: 'weekly-places', topic: 'explore', title: 'The Long Way Round', measure: 'placesCleared', target: 15,
    text: 'Clear 15 places on the islands this week. Old ground counts.', reward: { draw: 3, reed: 2, moon: 1, amber: 1, log: 1, dust: 25 },
  },
  {
    id: 'weekly-friends', topic: 'collect', title: 'Set More Places', measure: 'befriended', target: 8,
    text: 'Befriend 8 driftkin this week. Ones you already know count.', reward: { draw: 3, reed: 3, moon: 1, amber: 1, log: 1, dust: 15 },
  },
]);
// Two a week
export const WEEKLY = every('weekly', [
  {
    id: 'weekly-guards', topic: 'combat', title: 'Five Loud Cracks', measure: 'guardsBroken', target: 5,
    text: 'Break 5 guards this week.', reward: { draw: 3, shell: 3, pearl: 1, dust: 50, shard: 12 },
  },
  {
    id: 'weekly-clean', topic: 'combat', title: 'The Ferry Comes Back Full', measure: 'cleanWins', target: 6,
    text: 'Win 6 battles this week with nobody fainting.', reward: { draw: 3, shell: 3, dust: 40, shard: 12 },
  },
  {
    id: 'weekly-shield', topic: 'combat', title: 'Umbrella Season', measure: 'shielded', target: 800,
    text: 'Raise barriers worth 800 this week.', reward: { draw: 3, shell: 3, pearl: 1, dust: 40, shard: 12 },
  },
  {
    id: 'weekly-camps', topic: 'explore', title: 'Three Warm Stoves', measure: 'campsReached', target: 3,
    text: 'Reach 3 camps this week. The same one three times is fine.', reward: { draw: 3, reed: 5, shell: 2, dust: 50 },
  },
  {
    id: 'weekly-draws', topic: 'collect', title: 'Low Water, Long Walk', measure: 'draws', target: 10,
    text: 'Search the shore 10 times this week.', reward: { draw: 2, reed: 4, shell: 2, pearl: 1, dust: 50 },
  },
  {
    id: 'weekly-wishes', topic: 'bond', title: 'Whatever You Say', measure: 'wishesGranted', target: 8,
    text: 'Grant 8 wishes this week.', reward: { draw: 3, reed: 4, dust: 50, marble: 2, ribbon: 2 },
  },
  {
    id: 'weekly-care', topic: 'bond', title: 'Time Well Spent', measure: 'cared', target: 20,
    text: 'Look after your Familiars 20 times this week.', reward: { draw: 3, reed: 4, dust: 40, plum: 2, kelp: 2, nut: 2 },
  },
  {
    id: 'weekly-skills', topic: 'collect', title: 'Practice, Practice, Soup', measure: 'skillsRaised', target: 3,
    text: 'Raise skills 3 times this week.', reward: { draw: 2, shell: 1, dust: 90, shard: 12 },
  },
]);
