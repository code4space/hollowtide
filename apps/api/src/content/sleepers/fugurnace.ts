import { skill, ultimate } from '../effects.js';
import { say, tell } from '../cast.js';
import { neverLanded, sharing, times } from './feats.js';
import { percent, type SleeperDef } from './types.js';

export const FURNACE = {
  // What gets through its glass, shut and while it breathes in
  shut: 0.35, wide: 1.9,
  // Share of its health it has to lose in one breath
  burst: 0.18,
  storm: 0.7, cool: 0.45,
  // What the broken bubble costs it
  splinters: 0.06,
};

export const FUGURNACE_MOVES = {
  glassSpit: skill('glassSpit', 'Spit Glass', 'A 100% hit with a 50% chance to burn', ['enemy', 'ranged', 1], 'ember', { kind: 'hit', power: 1 }, { kind: 'status', status: 'burn', chance: 0.5, to: 'target' }),
  flare: skill('flare', 'Open the Damper', 'Hit every foe for 52%', ['foes', 'area', 2], 'lumen', { kind: 'hit', power: 0.52, to: 'foes' }),
  blowBubble: skill('blowBubble', 'Blow a Bubble', 'Puts one foe under glass, who cannot act in there', ['enemy', 'ranged', 3], 'lumen', { kind: 'condition', id: 'held', turns: 0, to: 'target' }),
  coolOff: skill('coolOff', 'Cool Off', `The glass goes hard. Takes ${percent(FURNACE.cool)} of the max HP of whoever is inside, and breaks`, ['enemy', 'area', 0], 'frost', { kind: 'crush', share: FURNACE.cool }),
  glassStorm: ultimate('glassStorm', 'Glass Storm', `Breathes out, for ${percent(FURNACE.storm)} of the max HP of every foe, with a 40% chance to burn`, 'foes', 'ember',
    { kind: 'crush', share: FURNACE.storm, to: 'foes' }, { kind: 'status', status: 'burn', chance: 0.4, to: 'foes' }),
};

export const FUGURNACE: SleeperDef = {
  id: 'fugurnace', species: 'Fugurnace', epithet: 'Holding Its Breath', islandId: 'kiln', place: 'Under Kiln Atoll', familiar: 'Pufferglass', flag: 'The Hot Breath',
  before: [
    say('tobin', 'You know how the lagoon goes up and down, and we all say that it is the tide? It is not the tide. It is breathing.'),
    say('tobin', 'It has been holding its breath for eleven days now. I do not like to think how it will let go. Mind the glass.'),
    tell('The floor of the lagoon has a seam in it, and the seam is white hot. It opens. It is a mouth.'),
  ],
  after: [
    say('tobin', 'Listen. In, and out. In, and out. I could cry. I am crying. It is the smoke.'),
    say('tobin', 'It has sneezed, and there is a small one sitting in my good bowl. It is still warm. I have told it not to run indoors.'),
  ],
  phases: [
    { name: 'In', text: 'Its glass lets little through. While it breathes in it is stretched thin, and enough damage bursts it.', says: 'It is full to the gills with fire, and very politely not breathing out.' },
    { name: 'Hold It', text: 'It blows a bubble round one of you. Break the glass before it cools.', says: 'Its cheeks go red, then yellow, then a colour that Tobin has a word for.' },
    { name: 'And Out', text: 'It hardly stops for breath now.', says: 'It cannot hold it any longer. Nobody could.', weather: 'kilnHeat' },
  ],
  gates: [0.66, 0.33],
  parts: [{ key: 'bubble', species: 'Glass Bubble', bulk: 0.1, guard: 2, from: 2, called: true }],
  moves: {
    glassSpit: { skill: FUGURNACE_MOVES.glassSpit, aim: 'strongest', danger: 'medium', answer: 'It spits at whoever hurts it most. Tide puts the fire out again.' },
    flare: { skill: FUGURNACE_MOVES.flare, aim: 'everyone', danger: 'medium', answer: 'Heal now and keep your big moves. It has to breathe in soon.' },
    blowBubble: { skill: FUGURNACE_MOVES.blowBubble, aim: 'strongest', danger: 'high', answer: 'Break the bubble. Your friend is free and acts at once, and the splinters hit its owner.' },
    coolOff: {
      skill: FUGURNACE_MOVES.coolOff, aim: 'weakest', danger: 'high', answer: 'Break the bubble before it has gone cold, or crack its Guard.',
      tell: { text: 'The bubble has stopped glowing. It is going hard.', stopped: 'The bubble cracks from top to bottom!' },
    },
    glassStorm: {
      skill: FUGURNACE_MOVES.glassStorm, aim: 'everyone', danger: 'high', answer: 'Hit it with everything while it breathes in. If it loses enough in one breath, it bursts.',
      tell: { text: 'It breathes in. And in. You can see right through it.', stopped: 'It goes off like a cork, all the way round the lagoon!' },
    },
  },
  cycles: {
    lead: [['glassSpit', 'flare', 'glassStorm'], ['blowBubble', 'flare', 'glassStorm', 'glassSpit'], ['glassStorm', 'blowBubble', 'flare']],
    bubble: [['coolOff'], ['coolOff'], ['coolOff']],
  },
  endText: 'It lets go of the longest breath in the world, very slowly, and the lagoon goes down with it.',
  depths: {
    1: { name: 'Ankle Deep', level: 30, strength: 2.2, bulk: 3.8, guard: 6, reward: { draw: 5, amber: 1, log: 1, pearl: 2, moon: 1, shard: 28, dust: 100 }, again: { notes: 1, dust: 36, shard: 1 }, title: 'handle-with-care' },
    2: { name: 'Over Your Head', level: 41, strength: 2.55, bulk: 4.2, guard: 7, reward: { draw: 6, amber: 1, log: 2, pearl: 3, moon: 1, shard: 46, dust: 125 }, again: { notes: 2, dust: 48, shard: 2 }, title: 'breath-of-glass' },
    3: { name: 'No Bottom', level: 52, strength: 2.7, bulk: 4.3, guard: 8, reward: { draw: 8, amber: 1, log: 2, memoir: 1, pearl: 4, moon: 2, shard: 70, dust: 165 }, again: { log: 1, dust: 62, shard: 3 }, title: 'the-first-furnace' },
  },
  feats: [
    { id: 'fugurnace-loud', name: 'Louder Than That', text: 'Burst it three times in one fight', reward: { shard: 10, dust: 45 }, met: times('answered:glassStorm', 3) },
    { id: 'fugurnace-free', name: 'Nobody in a Bottle', text: 'Win without a bubble ever going cold', reward: { pearl: 1, shard: 8 }, met: neverLanded('coolOff') },
    { id: 'fugurnace-ice', name: 'Bring Your Own Ice', text: 'Win with three Frost Familiars', reward: { moon: 1, shard: 12 }, met: sharing('frost') },
  ],
  notes: [
    { hint: 'Most of the time you might as well hit a window.', text: `Its glass keeps ${percent(1 - FURNACE.shut)} of every hit out. While it breathes in, it takes ${percent(FURNACE.wide - 1)} more instead.`, tries: 1 },
    { hint: 'It has to breathe in before it can breathe out.', text: `Take ${percent(FURNACE.burst)} of its health in that one breath and it bursts. Save skills and Momentum for it.`, tries: 1 },
    { hint: 'It wanted to keep one of you.', text: 'The bubble is thin. Whoever is freed acts at once, and the splinters go the right way.', done: 'phase2' },
    { hint: 'It cannot hold it for ever.', text: 'At the end every second turn is a breath. Do not spend everything on the first.', done: 'phase3' },
  ],
};
