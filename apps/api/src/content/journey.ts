import type { CareAct, Feature, PracticeId } from '@hollowtide/contracts';
import { CURIOUS } from './affinity.js';
import { LANDMARKS_NEEDED } from './cove.js';
import type { Facts } from './goals.js';

export interface JourneyStep {
  id: string; title: string; task: string;
  // Perrin, in the scene
  tip: string;
  // Kept in the journal to read again
  lesson: string[];
  to: string; opens: Feature[]; target: number;
  measure: (facts: Facts) => number;
}
const finished = (lesson: PracticeId) => ({ practised }: Facts) => Number(practised(lesson));
const drillAt = (lesson: PracticeId) => `/practice/${lesson}`;
const did = (facts: Facts, ...acts: CareAct[]) => acts.filter((act) => facts.cared(act) > 0).length;

// One new thing at a time. Reaching a step opens what it needs, for good
export const JOURNEY: JourneyStep[] = [
  {
    id: 'ashore', title: 'Ashore', task: 'Look at three things on the beach', to: '/cove', opens: ['cove'],
    target: LANDMARKS_NEEDED, measure: ({ landmarks }) => landmarks.length,
    tip: 'You are ashore. Easy now. Walk about, and look at whatever looks back.',
    lesson: ['Walk with the arrow keys, with W A S D, or by tapping where you want to go.', 'Go close to something and press Enter, or tap it, to have a look.'],
  },
  {
    id: 'partner', title: 'Somebody There', task: 'Go up to one of the three driftkin and choose it', to: '/cove', opens: ['starter'],
    target: 1, measure: ({ kin }) => kin.length,
    tip: 'Three of them, and all three are looking at you. Go slowly with the one that hides.',
    lesson: ['A wild creature is a driftkin. Once it chooses you back, it is your Familiar.', 'Tankers take the blows, Combat kinds deal them, and Support kinds keep the others going.'],
  },
  {
    id: 'trust', title: 'Something in Common', task: 'Pet your Familiar, and give it something to eat', to: '/cove', opens: ['care'],
    target: 2, measure: (facts) => did(facts, 'pet', 'feed'),
    tip: 'It does not know you yet. Hold your hand out flat, and have something to eat in the other one.',
    lesson: ['Every Familiar has its own nature. A shy one needs time, and a sleepy one needs a nap.', 'Watch how it answers. Food it loves, acts it loves and acts it cannot stand are all written down once you find out.', 'Its affinity never goes down. A day away costs nothing.'],
  },
  {
    id: 'ropes', title: 'Learning the Ropes', task: 'Finish the drill "Taking Turns"', to: drillAt('turns'), opens: ['harbour'],
    target: 1, measure: finished('turns'),
    tip: 'Before anybody sails anywhere: a dry run on the quay. I shout, you do it. Nobody gets wet.',
    lesson: ['The row at the top shows who acts next.', 'Hit a weak spot and a shield comes off their Guard. With none left they break, and lose a turn.', 'When something big is coming, Guard.'],
  },
  {
    id: 'landing', title: 'Drybell Landing', task: 'Sail to Drybell Cay and win the first fight', to: '/adventure', opens: ['adventure'],
    target: 1, measure: ({ places }) => places('drybell'),
    tip: 'The creatures on Drybell wake up scared. You will not be hurting them, only tiring them out.',
    lesson: ['Above each foe you can read what it is about to do, and to whom.', 'Momentum fills as you fight. At 100 you can use an ultimate.', 'Every drill can be played again on the practice quay.'],
  },
  {
    id: 'company', title: 'A Second Friend', task: 'Search the shore and befriend another driftkin', to: '/encounter', opens: ['encounter', 'collection'],
    target: 2, measure: ({ kin }) => kin.length,
    tip: 'One Familiar is brave. Two is a crew. Try the reeds.',
    lesson: ['A search brings somebody out of the reeds. Put bait down, then touch each ring as it meets the glow.', 'Good hands more than double your chance, and even a no makes it trust you a little more.', 'Nothing here costs money, ever.'],
  },
  {
    id: 'word', title: 'Say the Word', task: 'Finish the drill "Your Word"', to: drillAt('captain'), opens: ['captain'],
    target: 1, measure: finished('captain'),
    tip: 'They look at you when it gets loud. So you had better have something to say. Dry run, two minutes.',
    lesson: ['Heal before a big hit, not after it. A fallen friend cannot be healed.', 'A command costs Resolve and never a turn. You gain one Resolve each round.', 'Choose which commands you take along at your captain\'s desk.'],
  },
  {
    id: 'pages', title: 'Written Down', task: 'Collect a reward in the Journal', to: '/journal', opens: ['journal', 'almanac'],
    target: 1, measure: ({ tally }) => tally('goalsClaimed'),
    tip: 'Everybody at the harbour wants something done. It is all in the Journal, and they do pay.',
    lesson: ['The Journal holds the story, requests, and missions that change each day and week.', 'The Almanac fills up as you meet driftkin. Know one well and its hidden pages open.'],
  },
  {
    id: 'wishes', title: 'What It Would Like', task: 'Become Curious with any Familiar', to: '/cove', opens: ['bonds'],
    target: 1, measure: ({ bonds }) => Math.min(1, bonds(CURIOUS)),
    tip: 'It has started wanting things from you. That is a good sign. Mostly.',
    lesson: ['Each Familiar has up to three wishes a day. A wish is worth much more than anything else you can do.', 'Fights won together and a visit to its home island count as well.', 'As it grows closer it shares emotes, an accessory, its own stories, and at last a new look.'],
  },
  {
    id: 'crew', title: 'Three Hooks', task: 'Befriend three kinds of driftkin', to: '/encounter', opens: [],
    target: 3, measure: ({ kin }) => kin.length,
    tip: 'There are three coat hooks at the harbour. I have never seen anybody leave one empty.',
    lesson: ['A team is up to three Familiars. One of each role makes a Full Crew, and that helps all of them.', 'What one leaves on a foe, another can set off. Look for the bonds under your team.'],
  },
  {
    id: 'together', title: 'One After Another', task: 'Finish the drill "One After Another"', to: drillAt('together'), opens: [],
    target: 1, measure: finished('together'),
    tip: 'Three on the hooks. Now they must learn to finish each other\'s sentences. One more dry run.',
    lesson: ['Leave a burn, a shock or a chill on a foe, and another element sets it off.', 'Different elements on the same foe, one after another, build a Chain. Each link hits harder.', 'A team of three roles is a Full Crew. Look under your team to see what fits together.'],
  },
  {
    id: 'practice', title: 'Ropes and Chalk', task: 'Win a practice fight in the Arena', to: '/prepare', opens: ['arena'],
    target: 1, measure: ({ tally }) => tally('arenaWon'),
    tip: 'Moth has chalked a ring on the quay. Nobody gets hurt in it, except in their feelings.',
    lesson: ['The Arena is for practice. Foes there are always about as strong as you are.', 'Lose here, and all you lose is the argument.'],
  },
  {
    id: 'tollgrim', title: 'Whoever Has the Rope', task: 'Reach the top of the bell tower and beat Tollgrim', to: '/adventure', opens: [],
    target: 1, measure: ({ finished }) => Number(finished('drybell')),
    tip: 'Rest at a camp before you go up. The stairs are the easy part.',
    lesson: ['A Warden follows a rule of its own, and it is always written down. Read it before you go in.', 'When it gathers itself for something big, break its Guard to stop it.', 'You can start again from any camp you have reached.'],
  },
  {
    id: 'weather', title: 'Look Up', task: 'Finish the drill "Under a Changing Sky"', to: drillAt('weather'), opens: ['evolution'],
    target: 1, measure: finished('weather'),
    tip: 'You have rung in the weather now, so you had better learn to stand in it. Last dry run. This one is wet.',
    lesson: ['Weather makes two elements hit harder for everybody, friend and foe.', 'Some abilities bring weather, and some wait for it. Bring your own sky.', 'Weather also changes statuses. A chip under its name says how.'],
  },
  {
    id: 'lamps', title: 'Further Out', task: 'Reach a camp on Lanternmire', to: '/adventure', opens: ['tower', 'deep'],
    target: 1, measure: ({ camps }) => camps('lanternmire'),
    tip: 'One of yours has been looking at itself in the water. I would let it. And then the marsh.',
    lesson: ['Some Familiars change when they have lived enough. Its page tells you what it is waiting for, first as a hint.', 'The Spire has no top that anybody has found. Each floor leaves you a little more tired, and you may pick a boon.', 'Something sleeps under every island. Now that Drybell is quiet, you can hear it snore. Read what is known about it before you go down.'],
  },
];
// Drills the guide asks for, by the step that does
export const DRILL_STEPS: Partial<Record<PracticeId, string>> = { turns: 'ropes', captain: 'word', together: 'together', weather: 'weather' };
// Opens when the guide is behind you
export const OPEN_WATER: Feature[] = ['duels', 'highStakes', 'tides', 'mill'];
// Opens by what a player has done, once the guide is behind them
export interface Deed { feature: Feature; task: string; target: number; measure: (facts: Facts) => number }
export const DEEDS: Deed[] = [
  { feature: 'mate', task: 'Win 30 fights', target: 30, measure: ({ tally }) => tally('battlesWon') },
  { feature: 'stair', task: 'Finish Lanternmire', target: 1, measure: ({ finished }) => Number(finished('lanternmire')) },
  { feature: 'orrery', task: 'Finish Kiln Atoll', target: 1, measure: ({ finished }) => Number(finished('kiln')) },
  { feature: 'calling', task: 'Befriend 24 kinds of driftkin', target: 24, measure: ({ kin }) => kin.length },
];

export const FEATURE_NAMES: Record<Feature, string> = {
  cove: 'The Cove', starter: 'Your first partner', care: 'Looking after a Familiar', harbour: 'The harbour', adventure: 'Adventure', captain: 'Your commands', encounter: 'Encounter', collection: 'Collection',
  almanac: 'The Almanac', journal: 'The Journal', bonds: 'Wishes and presents', arena: 'The Arena', evolution: 'Evolution', tower: 'The Spire', duels: 'Duels and friends',
  highStakes: 'High Stakes', tides: 'Tide events', deep: 'The Undertow',
  mill: 'The Tide Mill', mate: 'Your first mate', stair: 'The Sunken Stair', orrery: 'The Broken Orrery', calling: 'Calling at the hollows',
};
export const FEATURES = Object.keys(FEATURE_NAMES) as Feature[];

export const openAt = (step: number): Feature[] => [...JOURNEY.slice(0, step + 1).flatMap(({ opens }) => opens), ...(step >= JOURNEY.length ? OPEN_WATER : [])];
export const openWith = (step: number, facts: Facts): Feature[] =>
  [...new Set([...openAt(step), ...(step >= JOURNEY.length ? DEEDS.filter(({ target, measure }) => measure(facts) >= target).map(({ feature }) => feature) : []), ...facts.granted])];
const openedBy = (feature: Feature) => JOURNEY.findIndex(({ opens }) => opens.includes(feature));
// What has to be done first, in words
export function lockText(feature: Feature): string {
  const deed = DEEDS.find((each) => each.feature === feature);
  if (deed) return deed.task;
  const at = openedBy(feature);
  const { task } = JOURNEY[at < 0 ? JOURNEY.length - 1 : Math.max(0, at - 1)]!;
  return task;
}
