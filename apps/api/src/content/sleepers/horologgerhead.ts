import type { WeatherId } from '@hollowtide/contracts';
import { skill, ultimate } from '../effects.js';
import { say, tell } from '../cast.js';
import { never, times, within } from './feats.js';
import { percent, type SleeperDef } from './types.js';

export const CLOCK = {
  // Rounds between two strokes, as long as it only turns back
  rounds: { 1: 4, 2: 3 },
  // Moves of yours until the last stroke, and when it lifts its hand
  strokes: 8, warns: 5,
  // Share of its health it got back, from which a defeat was the clock's
  toldFrom: 0.4,
  // Guard that every hit takes off on top, while its hand is up
  opens: 1,
  twelfth: 0.8,
  skies: ['springTide', 'kilnHeat', 'thunderhead', 'overgrowth', 'longDusk'] as WeatherId[],
};

export const HOROLOGGERHEAD_MOVES = {
  slowPaddle: skill('slowPaddle', 'Slow Paddle', 'A 125% hit. You can see it coming, and that does not help', ['enemy', 'melee', 1], 'tide', { kind: 'hit', power: 1.25 }),
  gearTeeth: skill('gearTeeth', 'Teeth of the Wheel', 'Hit every foe for 58% and lower their defence by 20% for 2 turns', ['foes', 'area', 2], 'lumen', { kind: 'hit', power: 0.58, to: 'foes' }, { kind: 'condition', id: 'defDown', turns: 2, to: 'foes', amount: 0.2 }),
  windUp: skill('windUp', 'Wind Up', 'Restores 2 Guard and gets a barrier', ['self', 'support', 2], 'lumen', { kind: 'mend', guard: 2, to: 'self' }, { kind: 'barrier', scale: 0.5, to: 'self' }),
  turnBack: skill('turnBack', 'Turn Back', 'Everybody, also the fallen, has the health again that they had when the clock was last set', ['foes', 'area', 0], 'lumen'),
  twelfthStroke: ultimate('twelfthStroke', 'The Twelfth Stroke', `Time is up. Takes ${percent(CLOCK.twelfth)} of the max HP of every foe`, 'foes', 'lumen', { kind: 'crush', share: CLOCK.twelfth, to: 'foes' }),
};

export const HOROLOGGERHEAD: SleeperDef = {
  id: 'horologgerhead', species: 'Horologgerhead', epithet: 'Keeping the Same Hour', islandId: 'stillwater', place: 'Under the Standing Sea', familiar: 'Tortock', flag: 'The Twelfth Hour',
  before: [
    say('halden', 'I built the machine around it, you know. I needed something that keeps time. I did not ask it first. I was in a hurry.'),
    say('halden', 'It has turned the same hour back for forty years, so that the wave would never arrive. It is very tired of that hour. So am I.'),
    tell('The floor of the observatory is a shell. It has numbers on it, and one of them has just lit up.'),
  ],
  after: [
    say('halden', 'Do you hear that? No. Nor do I. It has stopped ticking. It is only asleep, like anybody.'),
    say('halden', 'There was an egg in the works. It has hatched, and it says that it is a quarter past. I have not known what time it is since I was forty.'),
  ],
  phases: [
    { name: 'Four Rounds Ago', text: 'Every four rounds it turns back all health to what it was, yours and its own. Just before it strikes, every hit takes 1 more Guard off. A broken Guard stops the clock.', says: 'Something under the floor clears its throat, and then it strikes one.' },
    { name: 'All Weathers', text: 'Three rounds now, and with every round the sky is another one.', says: 'The hands go faster. Morning, noon and last Tuesday go by overhead.' },
    { name: 'Nearly Twelve', text: 'It turns nothing back any more. Every move of yours is a stroke, and after the ninth time is up.', says: 'It lets go of the hour that it has held for forty years. The clock begins to count.' },
  ],
  gates: [0.66, 0.36],
  parts: [],
  moves: {
    slowPaddle: { skill: HOROLOGGERHEAD_MOVES.slowPaddle, aim: 'healthiest', danger: 'medium', answer: 'It takes its time, and it means the healthiest of you. Guard with that one.' },
    gearTeeth: { skill: HOROLOGGERHEAD_MOVES.gearTeeth, aim: 'everyone', danger: 'medium', answer: 'A cure takes the lowered defence off again. Barriers go up before it, not after.' },
    windUp: { skill: HOROLOGGERHEAD_MOVES.windUp, aim: 'self', danger: 'low', answer: 'It mends its Guard. Break the rest of it before its turn comes round.' },
    turnBack: { skill: HOROLOGGERHEAD_MOVES.turnBack, aim: 'everyone', danger: 'high', answer: 'In the round before, each hit takes 1 more Guard off. Break it to stop the clock, or let it strike on purpose.' },
    twelfthStroke: {
      skill: HOROLOGGERHEAD_MOVES.twelfthStroke, aim: 'everyone', danger: 'high', answer: 'While its hand is up, each hit takes 1 more Guard off. Break it, and the hands fall back to the start.',
      tell: { text: 'The great hand goes up, and there is hardly any clock left in front of it.', stopped: 'The hands spin back to the beginning!' },
    },
  },
  cycles: { lead: [['slowPaddle', 'gearTeeth', 'windUp'], ['gearTeeth', 'slowPaddle', 'windUp'], ['slowPaddle', 'gearTeeth']] },
  endText: 'It draws in its head. Somewhere inside, very quietly, it strikes good night.',
  depths: {
    1: { name: 'Ankle Deep', level: 50, strength: 2.5, bulk: 3.8, guard: 6, reward: { draw: 5, amber: 1, log: 1, pearl: 2, moon: 1, shard: 36, dust: 140 }, again: { notes: 1, dust: 52, shard: 2 }, title: 'a-minute-early' },
    2: { name: 'Over Your Head', level: 55, strength: 2.55, bulk: 3.8, guard: 7, reward: { draw: 6, amber: 1, log: 2, pearl: 3, moon: 1, shard: 58, dust: 165 }, again: { notes: 2, dust: 60, shard: 3 }, title: 'the-twelfth-stroke' },
    3: { name: 'No Bottom', level: 60, strength: 2.65, bulk: 3.8, guard: 7, reward: { draw: 8, amber: 1, log: 2, memoir: 1, pearl: 4, moon: 2, shard: 82, dust: 200 }, again: { log: 1, dust: 72, shard: 4 }, title: 'keeper-of-hours' },
  },
  feats: [
    { id: 'horologgerhead-once', name: 'No Second Thoughts', text: 'Win without it ever turning the clock back', reward: { shard: 14, dust: 60 }, met: never('turnedBack') },
    { id: 'horologgerhead-again', name: 'Thank You for That', text: 'Let its clock bring a fallen friend back, and win', reward: { pearl: 1, shard: 10 }, met: times('broughtBack', 1) },
    { id: 'horologgerhead-early', name: 'Ahead of Time', text: 'Win within twelve rounds', reward: { moon: 1, shard: 14 }, met: within(12) },
  ],
  notes: [
    { hint: 'You had it nearly down. Then you had not.', text: 'When the clock strikes, everybody has the health again that they had when it was last set. The pale bar shows how much it would get back.', tries: 1 },
    { hint: 'It missed a beat when its Guard broke.', text: 'In the round before it strikes, each hit takes off 1 more Guard. Break it, and what is done stays done. Many small hits do it best.', tries: 1 },
    { hint: 'The weather would not make up its mind.', text: 'The next sky is always written below. Hold a skill for the round in which its element is lifted.', done: 'phase2' },
    { hint: 'It counted out loud, and it was counting you.', text: 'In the end every move is a stroke, a small one as much as a great one. Words from the captain cost nothing.', done: 'phase3' },
  ],
};
