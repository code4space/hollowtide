import { skill, ultimate } from '../effects.js';
import { say, tell } from '../cast.js';
import { neverLanded, tiersUpTo, without } from './feats.js';
import { percent, type SleeperDef } from './types.js';

export const LULLABY = {
  // Pairs of lamps until it says good night, and how many burn at the beginning
  lamps: { 1: 3, 2: 3, 3: 2 }, lit: 2,
  // Different moves in a row that put one out
  kinds: 3,
  night: 0.5, dozes: 0.08, grows: 0.05, repeats: 0.8,
};

export const AXOLULLABY_MOVES = {
  softTail: skill('softTail', 'Tail Like a Pillow', 'A 105% hit, much softer than it looks and much heavier', ['enemy', 'melee', 1], 'gloom', { kind: 'hit', power: 1.05 }),
  hushNow: skill('hushNow', 'Hush, Now', 'Hit every foe for 50% and take 8 Momentum', ['foes', 'area', 2], 'gloom', { kind: 'hit', power: 0.5, to: 'foes' }, { kind: 'sap', amount: 8 }),
  growBack: skill('growBack', 'Grow Back', `Restores ${percent(LULLABY.grows)} HP and is cured`, ['self', 'support', 2], 'bloom', { kind: 'heal', share: LULLABY.grows, to: 'self' }, { kind: 'cure', to: 'self' }),
  goodNight: ultimate('goodNight', 'Good Night', `Takes ${percent(LULLABY.night)} of the max HP of every foe, puts them to sleep, and restores ${percent(LULLABY.dozes)} of its own`, 'foes', 'gloom',
    { kind: 'crush', share: LULLABY.night, to: 'foes' }, { kind: 'status', status: 'sleep', chance: 1, to: 'foes' }, { kind: 'heal', share: LULLABY.dozes, to: 'self' }),
  sayItBack: skill('sayItBack', 'Say It Back', `Uses the skill one of you used last, at ${percent(LULLABY.repeats)}. Without one it is a 60% hit`, ['enemy', 'ranged', 0], 'bloom', { kind: 'hit', power: 0.6 }),
};

export const AXOLULLABY: SleeperDef = {
  id: 'axolullaby', species: 'Axolullaby', epithet: 'Never Quite Grew Up', islandId: 'lanternmire', place: 'Under Lanternmire', familiar: 'Insomnolotl', flag: 'The Night Light',
  before: [
    say('nettie', 'Can you hear it? Do not hum along. I hummed along on the first night, and I woke up in the reeds.'),
    say('nettie', 'It is only small. Well. It is very large, but it is only small. It used to sing until the water rocked it off. Now it sings, and everybody drops off but it.'),
    tell('Far down in the black water, one after another, six pale lamps go on.'),
  ],
  after: [
    say('nettie', 'There. Did you see? It put its own lamps out. It has never done that before.'),
    say('nettie', 'I believe I shall sit down for a moment. No. There is one of them up here, and it wants a story.'),
  ],
  phases: [
    { name: 'One More Song', text: 'The same kind of move twice in a row lights two lamps. Three different kinds in a row put two out.', says: 'Something in the dark begins to hum. It is a very good tune, and that is the trouble with it.' },
    { name: 'A Dream of You', text: 'It dreams up one of you, who says back the last skill that was used.', says: 'Its eyes are shut. Somebody you know comes walking out from under the lids.' },
    { name: 'Long After Bedtime', text: 'Only four lamps are left, and four are enough.', says: 'The lamps burn low, and lower. It is so late that it is nearly early.', weather: 'longDusk' },
  ],
  gates: [0.74, 0.37],
  parts: [{ key: 'dream', species: 'Borrowed Dream', bulk: 0.2, guard: 3, from: 2 }],
  moves: {
    softTail: { skill: AXOLULLABY_MOVES.softTail, aim: 'weakest', danger: 'medium', answer: 'It turns over onto whoever is weakest. A barrier or a heal there is well spent.' },
    hushNow: { skill: AXOLULLABY_MOVES.hushNow, aim: 'everyone', danger: 'medium', answer: 'It takes your Momentum along. Let the big one go before, not after.' },
    growBack: { skill: AXOLULLABY_MOVES.growBack, aim: 'self', danger: 'low', answer: 'If it is Broken before its turn, it grows nothing back.' },
    goodNight: {
      skill: AXOLULLABY_MOVES.goodNight, aim: 'everyone', danger: 'high', answer: 'Three different kinds of moves in a row, say a skill, an Attack and a Guard, and it loses the tune.',
      tell: { text: 'All its lamps are lit. It takes a deep breath, and yawns.', stopped: 'It has lost the tune, and looks about for it!' },
    },
    sayItBack: { skill: AXOLULLABY_MOVES.sayItBack, aim: 'healthiest', danger: 'medium', answer: 'Let the last skill before its turn be one that you would not mind getting back.' },
  },
  cycles: {
    lead: [['softTail', 'hushNow', 'growBack'], ['hushNow', 'softTail', 'growBack'], ['softTail', 'hushNow']],
    dream: [['sayItBack'], ['sayItBack'], ['sayItBack']],
  },
  endText: 'One by one it puts its own lamps out, and is asleep before the last.',
  depths: {
    1: { name: 'Ankle Deep', level: 20, strength: 1.7, bulk: 4.2, guard: 6, reward: { draw: 5, amber: 1, log: 1, pearl: 2, moon: 1, shard: 24, dust: 80 }, again: { notes: 1, dust: 28, shard: 1 }, title: 'up-past-bedtime' },
    2: { name: 'Over Your Head', level: 34, strength: 1.85, bulk: 4.2, guard: 7, reward: { draw: 6, amber: 1, log: 2, pearl: 3, moon: 1, shard: 40, dust: 105 }, again: { notes: 2, dust: 42, shard: 2 }, title: 'counts-the-lamps' },
    3: { name: 'No Bottom', level: 49, strength: 2, bulk: 4.3, guard: 8, reward: { draw: 8, amber: 1, log: 2, memoir: 1, pearl: 4, moon: 2, shard: 64, dust: 150 }, again: { log: 1, dust: 58, shard: 3 }, title: 'the-mires-lullaby' },
  },
  feats: [
    { id: 'axolullaby-awake', name: 'Nobody Nods Off', text: 'Win without ever being told good night', reward: { shard: 10, dust: 40 }, met: neverLanded('goodNight') },
    { id: 'axolullaby-small', name: 'Children\'s Hour', text: 'Win with three Familiars of tier 4 or lower', reward: { pearl: 1, shard: 8 }, met: tiersUpTo(4) },
    { id: 'axolullaby-plain', name: 'No Singing Back', text: 'Win without a Support', reward: { moon: 1, shard: 10 }, met: without('Support') },
  ],
  notes: [
    { hint: 'It hums louder when you repeat yourself.', text: 'Attack, Guard, skill and ultimate are four kinds of moves. The same kind twice in a row lights two of its six lamps.', tries: 1 },
    { hint: 'Once it stopped in the middle of the song.', text: 'Three different kinds in a row put two lamps out. With none left it loses the tune, and is open.', done: 'answered' },
    { hint: 'Somebody down there looked familiar.', text: 'The dream uses the last skill any of you used. Give it something small to say.', done: 'phase2' },
    { hint: 'It never let you hear the end.', text: 'In the long dusk four lamps are enough. A Clear Mind on the team cannot be sung to sleep.', done: 'phase3' },
  ],
};
