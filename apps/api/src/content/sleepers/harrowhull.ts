import { skill, ultimate } from '../effects.js';
import { say, tell } from '../cast.js';
import { neverFell, tiersUpTo, times } from './feats.js';
import { percent, type SleeperDef } from './types.js';

export const HARROW = {
  // What the hatch leaves of a hit on whoever is behind it
  covered: 0.3,
  drop: 0.8,
  // Lost with every turn in its grip, and turns until it tires
  squeeze: 0.14, grip: 3,
  under: 0.7,
  // Rounds an arm stays down, and the health it comes back with
  rests: { 1: 4, 2: 3, 3: 2 }, regrows: 0.7,
};

export const HARROWHULL_MOVES = {
  inkBroadside: skill('inkBroadside', 'Ink Broadside', 'Hit every foe for 45% and lower their attack by 15% for 2 turns', ['foes', 'area', 2], 'gloom',
    { kind: 'hit', power: 0.45, to: 'foes' }, { kind: 'condition', id: 'atkDown', turns: 2, to: 'foes', amount: 0.15 }),
  loosePlanks: skill('loosePlanks', 'Loose Planks', 'A 95% hit with whatever comes off the wreck', ['enemy', 'ranged', 1], 'tide', { kind: 'hit', power: 0.95 }),
  dragAnchor: skill('dragAnchor', 'Dragging Anchor', 'An 85% hit that leaves the target last in line', ['enemy', 'melee', 1], 'stone', { kind: 'hit', power: 0.85 }, { kind: 'delay' }),
  anchorDrop: skill('anchorDrop', 'Anchor Drop', `Takes ${percent(HARROW.drop)} of the max HP of one foe`, ['enemy', 'area', 3], 'stone', { kind: 'crush', share: HARROW.drop }),
  slamHatch: skill('slamHatch', 'Slam the Hatch', 'A 60% hit, and a barrier for the wreck', ['enemy', 'melee', 1], 'bloom', { kind: 'hit', power: 0.6 }, { kind: 'barrier', scale: 0.5, to: 'team' }),
  haulIn: skill('haulIn', 'Haul In', 'Takes hold of one foe, who cannot act until it lets go', ['enemy', 'melee', 3], 'bloom', { kind: 'hit', power: 0.35 }, { kind: 'condition', id: 'held', turns: 0, to: 'target' }),
  squeeze: skill('squeeze', 'Squeeze', `Takes ${percent(HARROW.squeeze)} of the max HP of whoever it holds`, ['enemy', 'melee', 0], 'bloom', { kind: 'crush', share: HARROW.squeeze }),
  everybodyUnder: ultimate('everybodyUnder', 'Everybody Under', `Pulls every foe under, for ${percent(HARROW.under)} of their max HP`, 'foes', 'tide', { kind: 'crush', share: HARROW.under, to: 'foes' }),
};

export const HARROWHULL: SleeperDef = {
  id: 'harrowhull', species: 'Harrowhull', epithet: 'Still Has All Hands', islandId: 'drybell', place: 'Under Drybell Cay', familiar: 'Inkeeper', flag: 'The Torn Jack',
  before: [
    say('isolde', 'You thought the bell was for the tide. So does everybody. It is easier to explain.'),
    say('isolde', 'The tide rocked something to sleep under this island. The bell told it that somebody was still up. Now there is no tide, and I have run out of arm.'),
    tell('Out on the dry sand the wreck of the Harrow has moved. It is standing up.'),
  ],
  after: [
    say('isolde', 'There. It has put the ship down. It used to do that when it was small.'),
    say('isolde', 'Something has stayed awake, though. It is about so high, and it has put the kettle on.'),
  ],
  phases: [
    { name: 'Under the Keel', text: 'The Hatch Arm covers the wreck. The Anchor Arm marks somebody, and drops the anchor a turn later.', says: 'The wreck of the Harrow opens one eye.' },
    { name: 'All Hands', text: 'The Hatch Arm takes hold of one of you. While it holds on, nothing covers the wreck.', says: 'The deck comes off. There are a great many arms, and two of them want you.' },
    { name: 'The Water Comes Back', text: 'It draws the sea in and pulls everybody under. Every arm that is down makes that weaker.', says: 'Far out, for the first time in eleven days, the sea moves.', weather: 'springTide' },
  ],
  gates: [0.68, 0.36],
  parts: [{ key: 'anchor', species: 'Anchor Arm', bulk: 0.24, guard: 3 }, { key: 'hatch', species: 'Hatch Arm', bulk: 0.28, guard: 3 }],
  moves: {
    inkBroadside: { skill: HARROWHULL_MOVES.inkBroadside, aim: 'everyone', danger: 'medium', answer: 'Heal before the next one, and wash the ink off with a cure.' },
    loosePlanks: { skill: HARROWHULL_MOVES.loosePlanks, aim: 'weakest', danger: 'medium', answer: 'It throws at whoever is weakest. Do not leave anybody low.' },
    dragAnchor: { skill: HARROWHULL_MOVES.dragAnchor, aim: 'strongest', danger: 'medium', answer: 'Fell the Anchor Arm, or put a barrier on whoever hits hardest.' },
    anchorDrop: {
      skill: HARROWHULL_MOVES.anchorDrop, aim: 'strongest', danger: 'high', answer: 'If the marked one Guards, the anchor sticks in the sand and the arm is open.',
      tell: { text: 'The Anchor Arm goes up, a long way up.', stopped: 'The anchor falls the wrong way!' },
    },
    slamHatch: { skill: HARROWHULL_MOVES.slamHatch, aim: 'healthiest', danger: 'low', answer: 'Break the Hatch Arm first. Behind it the wreck hardly feels a thing.' },
    haulIn: {
      skill: HARROWHULL_MOVES.haulIn, aim: 'healthiest', danger: 'high', answer: 'Break or fell the Hatch Arm to get a friend back. While it holds on, the wreck is uncovered.',
      tell: { text: 'The Hatch Arm lets go of the hatch and feels about for somebody.', stopped: 'The Hatch Arm closes on nothing!' },
    },
    squeeze: { skill: HARROWHULL_MOVES.squeeze, aim: 'healthiest', danger: 'low', answer: 'Break or fell the Hatch Arm and it lets go at once.' },
    everybodyUnder: {
      skill: HARROWHULL_MOVES.everybodyUnder, aim: 'everyone', danger: 'high', answer: 'Every arm that is down takes a third off it. With both down it goes wrong, and the wreck is open.',
      tell: { text: 'Both arms dig in. The water runs out from under your feet.', stopped: 'The sea slips through its fingers!' },
    },
  },
  cycles: {
    lead: [['loosePlanks', 'inkBroadside'], ['inkBroadside', 'loosePlanks', 'loosePlanks'], ['everybodyUnder', 'loosePlanks', 'inkBroadside']],
    anchor: [['dragAnchor', 'anchorDrop'], ['anchorDrop', 'dragAnchor'], ['anchorDrop']],
    hatch: [['slamHatch'], ['haulIn', 'slamHatch'], ['slamHatch', 'haulIn']],
  },
  endText: 'The Harrow settles into the sand, all hands folded.',
  depths: {
    1: { name: 'Ankle Deep', level: 11, strength: 1.37, bulk: 1.95, guard: 6, reward: { draw: 5, amber: 1, log: 1, pearl: 2, moon: 1, shard: 20, dust: 60 }, again: { notes: 1, dust: 20, shard: 1 }, title: 'all-hands' },
    2: { name: 'Over Your Head', level: 27, strength: 1.6, bulk: 2.1, guard: 7, reward: { draw: 6, amber: 1, log: 2, pearl: 3, moon: 1, shard: 35, dust: 90 }, again: { notes: 2, dust: 35, shard: 2 }, title: 'holds-their-breath' },
    3: { name: 'No Bottom', level: 46, strength: 1.9, bulk: 2.3, guard: 8, reward: { draw: 8, amber: 1, log: 2, memoir: 1, pearl: 4, moon: 2, shard: 60, dust: 140 }, again: { log: 1, dust: 55, shard: 3 }, title: 'the-harrows-captain' },
  },
  feats: [
    { id: 'harrowhull-empty', name: 'Empty-Handed', text: 'Have both arms down at the same time', reward: { shard: 8, dust: 30 }, met: times('bothDown', 1) },
    { id: 'harrowhull-dry', name: 'Dry Feet', text: 'Win without anybody falling', reward: { pearl: 1, dust: 30 }, met: neverFell },
    { id: 'harrowhull-small', name: 'Small Crew, Big Fish', text: 'Win with three Familiars of tier 3 or lower', reward: { moon: 1, shard: 10 }, met: tiersUpTo(3) },
  ],
  notes: [
    { hint: 'Something hangs over one of you before it falls.', text: 'The anchor needs a whole turn to come down. If the marked one Guards, it sticks, and the arm is open.', tries: 1 },
    { hint: 'It never lets go of that hatch.', text: `While the Hatch Arm stands, the wreck takes ${percent(1 - HARROW.covered)} less. Broken arms cover nothing.`, tries: 1 },
    { hint: 'You have not seen it with the deck off.', text: 'An arm that holds one of you cannot cover the wreck. Free your friend, or hit it where it is soft.', done: 'phase2' },
    { hint: 'The sea does something at the end.', text: 'Everybody Under is as strong as the arms that pull. Save something big for them.', done: 'phase3' },
  ],
};
