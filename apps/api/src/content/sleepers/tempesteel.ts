import { skill, ultimate } from '../effects.js';
import { say, tell } from '../cast.js';
import { never, rolesOnly, times } from './feats.js';
import { percent, type SleeperDef } from './types.js';

export const TEMPEST = {
  // Share of max HP a bolt takes
  bolt: 0.27,
  sky: 0.6,
  // What gets through while it is up in the clouds
  aloft: 0.6,
  // Rounds without lightning once it was struck itself, and how much harder it hits then
  rest: 2,
  fury: 1.35,
  bolts: { 1: 1, 2: 1, 3: 2 },
};

export const TEMPESTEEL_MOVES = {
  tailSnap: skill('tailSnap', 'Tail Snap', 'A 120% hit', ['enemy', 'melee', 1], 'spark', { kind: 'hit', power: 1.2 }),
  coldCurrent: skill('coldCurrent', 'Cold Current', 'Hit every foe for 58%, with a 30% chance to chill', ['foes', 'area', 2], 'frost', { kind: 'hit', power: 0.58, to: 'foes' }, { kind: 'status', status: 'chill', chance: 0.3, to: 'foes' }),
  lightning: skill('lightning', 'Lightning', `Strikes a turn, not a target. Takes ${percent(TEMPEST.bolt)} of the max HP of whoever has it, and shocks`, ['enemy', 'ranged', 0], 'spark', { kind: 'crush', share: TEMPEST.bolt }, { kind: 'status', status: 'shock', chance: 1, to: 'target' }),
  wholeSky: ultimate('wholeSky', 'The Whole Sky', `Brings all of it down, for ${percent(TEMPEST.sky)} of the max HP of every foe`, 'foes', 'spark', { kind: 'crush', share: TEMPEST.sky, to: 'foes' }),
};

export const TEMPESTEEL: SleeperDef = {
  id: 'tempesteel', species: 'Tempesteel', epithet: 'The Weather, in Person', islandId: 'vane', place: 'Behind the Vane Stacks', familiar: 'Reelectric', flag: 'The Forked Pennant',
  before: [
    say('orla', 'I have told everybody for thirty years that the storm behind the Stacks is stationary. That is correct. It was asleep.'),
    say('orla', 'It strikes at intervals. It does not aim at people, it aims at moments. I have a table. Move the moment and you move the lightning.'),
    tell('The cloud lifts its head. It has been one long cloud the whole time.'),
  ],
  after: [
    say('orla', 'Earthed. In the literal sense. I shall need a new column.'),
    say('orla', 'A small one has been winding itself round my barometer since this morning. It is ruining the readings. I have given it a name.'),
  ],
  phases: [
    { name: 'A Drop in Pressure', text: 'It always goes last. Lightning hangs over a turn before it and strikes whoever has that one. Each Guard moves it on by one.', says: 'Every hair on every one of you stands up at once.' },
    { name: 'Back Up There', text: 'It fights from the clouds, where little reaches it. Only its own lightning brings it down.', says: 'It goes up, and up, and there is still some of it down here.' },
    { name: 'The Eye of It', text: 'Two bolts each round now, and the whole sky behind them.', says: 'It goes quiet. That is not better.', weather: 'thunderhead' },
  ],
  gates: [0.66, 0.33],
  parts: [],
  moves: {
    tailSnap: { skill: TEMPESTEEL_MOVES.tailSnap, aim: 'strongest', danger: 'medium', answer: 'It snaps at whoever hurts it most. A Tanker can step in front.' },
    coldCurrent: { skill: TEMPESTEEL_MOVES.coldCurrent, aim: 'everyone', danger: 'medium', answer: 'A chilled one is slower. Look at the order again, the lightning may be over somebody else.' },
    lightning: { skill: TEMPESTEEL_MOVES.lightning, aim: 'weakest', danger: 'high', answer: 'Each Guard moves the lightning on by one turn. Let it end up on Tempesteel itself.' },
    wholeSky: {
      skill: TEMPESTEEL_MOVES.wholeSky, aim: 'everyone', danger: 'high', answer: 'Lead a bolt into it, or break its Guard. Failing that, Hold the Line.',
      tell: { text: 'It has the whole sky in its coils, and pulls it tight.', stopped: 'The sky comes loose, and most of it lands on the eel!' },
    },
  },
  cycles: { lead: [['tailSnap', 'coldCurrent'], ['coldCurrent', 'tailSnap'], ['wholeSky', 'tailSnap', 'coldCurrent']] },
  endText: 'It coils up around the tallest rock, three times, and rumbles, and that is only snoring.',
  depths: {
    1: { name: 'Ankle Deep', level: 40, strength: 1.7, bulk: 3.8, guard: 6, reward: { draw: 5, amber: 1, log: 1, pearl: 2, moon: 1, shard: 32, dust: 120 }, again: { notes: 1, dust: 44, shard: 2 }, title: 'well-earthed' },
    2: { name: 'Over Your Head', level: 48, strength: 1.88, bulk: 4.1, guard: 7, reward: { draw: 6, amber: 1, log: 2, pearl: 3, moon: 1, shard: 52, dust: 145 }, again: { notes: 2, dust: 54, shard: 3 }, title: 'rides-the-bolt' },
    3: { name: 'No Bottom', level: 56, strength: 2.05, bulk: 4.3, guard: 8, reward: { draw: 8, amber: 1, log: 2, memoir: 1, pearl: 4, moon: 2, shard: 76, dust: 180 }, again: { log: 1, dust: 66, shard: 4 }, title: 'the-storms-tail' },
  },
  feats: [
    { id: 'tempesteel-earthed', name: 'Good Earthing', text: 'Bring it down with its own lightning four times', reward: { shard: 12, dust: 50 }, met: times('answered:lightning', 4) },
    { id: 'tempesteel-dry', name: 'Not a Hair Singed', text: 'Win without lightning striking any of you', reward: { pearl: 1, shard: 10 }, met: never('struck') },
    { id: 'tempesteel-boots', name: 'Rubber Boots', text: 'Win with three Tankers', reward: { moon: 1, shard: 12 }, met: rolesOnly('Tanker') },
  ],
  notes: [
    { hint: 'It was not aiming at you. It was aiming at just then.', text: 'The lightning hangs over a turn in the order, and strikes whoever has that turn when it comes.', tries: 1 },
    { hint: 'It flinched once, when it was its own turn.', text: `Each Guard moves the lightning on by one turn. On the turn of Tempesteel it brings it down, and it is open. The clouds are empty for ${TEMPEST.rest} rounds after that, and it hits ${percent(TEMPEST.fury - 1)} harder itself.`, tries: 1 },
    { hint: 'You could hardly reach it up there.', text: `In the clouds it takes ${percent(1 - TEMPEST.aloft)} less. Brought down, it takes everything. Save your best for then.`, done: 'phase2' },
    { hint: 'It pulled the sky tight, and you did not stay to look.', text: 'The Whole Sky needs a turn. One bolt in the right place undoes it, and slowing or hurrying somebody moves a turn as well.', done: 'phase3' },
  ],
};
