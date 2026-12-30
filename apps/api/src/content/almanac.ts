import type { AlmanacMilestone } from '@hollowtide/contracts';

// What the server keeps about one kind
export interface Standing { met: number; befriended: number; wins: number; level: number; star: number }
export interface Condition { text: string; of: keyof Standing; target: number }
// Any one way is enough
export interface Rung { name: string; ways: Condition[][] }

const once = (text: string, of: keyof Standing): Condition[][] => [[{ text, of, target: 1 }]];
const together = (target: number): Condition[] => [{ text: 'Win battles together', of: 'wins', target }];
const against = (target: number): Condition[] => [{ text: 'Win against it, here or in the Spire', of: 'wins', target }];

export const LADDER: Rung[] = [
  { name: 'Unmet', ways: [[]] },
  { name: 'Sighted', ways: once('Meet it', 'met') },
  { name: 'Befriended', ways: once('Befriend it', 'befriended') },
  { name: 'Trusted', ways: [together(10), [{ text: 'Or bring it to level 20', of: 'level', target: 20 }]] },
  { name: 'Kindred', ways: [together(30), [{ text: 'Or bring it to 3 stars', of: 'star', target: 3 }, { text: 'and to level 30', of: 'level', target: 30 }]] },
];
// Nobody befriends a Warden beast
export const WARDEN_LADDER: Rung[] = [
  { name: 'Unmet', ways: [[]] },
  { name: 'Faced', ways: once('Face it', 'met') },
  { name: 'Beaten', ways: [against(1)] },
  { name: 'Respected', ways: [against(3)] },
  { name: 'Understood', ways: [against(8)] },
];

const putToSleep = (target: number): Condition[] => [{ text: 'Put it to sleep in the Undertow', of: 'wins', target }];
export const SLEEPER_LADDER: Rung[] = [
  { name: 'Unmet', ways: [[]] },
  { name: 'Woken', ways: once('Go down to it', 'met') },
  { name: 'Put to sleep', ways: [putToSleep(1)] },
  { name: 'Sleeping well', ways: [putToSleep(2)] },
  { name: 'Known by its dreams', ways: [putToSleep(4)] },
];

export const ALMANAC_MILESTONES: Pick<AlmanacMilestone, 'at' | 'reward'>[] = [
  { at: 10, reward: { draw: 3, reed: 4, shell: 1, dust: 40 } },
  { at: 25, reward: { draw: 5, shell: 3, pearl: 2, dust: 80, shard: 10 } },
  { at: 40, reward: { draw: 6, shell: 4, pearl: 3, dust: 120, shard: 20 } },
  { at: 55, reward: { draw: 8, shell: 6, pearl: 4, moon: 1, dust: 160, shard: 30 } },
  { at: 70, reward: { draw: 10, shell: 7, pearl: 6, moon: 2, dust: 250, shard: 60 } },
  { at: 90, reward: { draw: 12, shell: 8, pearl: 8, moon: 3, dust: 320, shard: 90 } },
  { at: 111, reward: { draw: 15, shell: 10, pearl: 10, moon: 4, dust: 400, shard: 120 } },
];
