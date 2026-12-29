import { say, tell } from '../cast.js';
import type { Island } from '../islands.js';

export const KILN: Island = {
  id: 'kiln', name: 'Kiln Atoll', levels: [19, 28], start: 'jetty',
  tagline: 'Every kiln is lit, day and night. The glassmaker has stopped taking orders, and will not say what it is for.',
  aftermath: 'The kilns are cooling, slowly, the way glass likes it. Tobin is teaching again.',
  travel: {
    kind: 'heat', max: 6, burn: 0.15, name: 'Heat',
    text: 'Every place you walk to adds heat, and some add far more than others. While the gauge is full, each step costs the whole team 15% HP. Springs cool you down, and camps clear it.',
  },
  nodes: [
    {
      id: 'jetty', name: 'Slag Jetty', kind: 'battle', x: 4, y: 30, exits: ['row', 'shade'], heat: 1,
      before: [
        tell('The jetty is made of old glass, brown and green, worn smooth. It is too warm to stand still on.'),
        say('perrin', 'Six kilns on this atoll, and I have never seen more than two lit. Today I count six. My hull is complaining.'),
      ],
      after: [say('perrin', 'Walk in the shade if there is any. Drink if there is water. That is all the wisdom I have.')],
      fight: { grade: 'wild', level: 19, strength: 1.08, guard: 3, skillRank: 2, foes: [{ elements: ['stone'], tiers: [3, 5] }, { elements: ['ember'], tiers: [3, 5] }, { elements: ['stone', 'spark'], tiers: [2, 4] }] },
      first: { draw: 1, shell: 1, dust: 20 }, repeat: { dust: 10 },
    },
    {
      id: 'row', name: 'Furnace Row', kind: 'battle', x: 17, y: 11, exits: ['garden'], heat: 3,
      before: [tell('Both sides of the street are on fire, on purpose. The creatures here like it that way.')],
      after: [tell('An apprentice, black to the eyebrows, leans out and hands you a bucket of sand. You never find out why.')],
      fight: { quirks: ['hothead'], weather: 'kilnHeat', grade: 'wild', level: 20, strength: 1.13, guard: 3, skillRank: 2, foes: [{ elements: ['ember'], tiers: [3, 5] }, { elements: ['ember'], tiers: [4, 6] }, { elements: ['spark'], tiers: [3, 5] }] },
      first: { draw: 1, shell: 1, dust: 25 }, repeat: { dust: 11 },
    },
    {
      id: 'shade', name: 'The Only Shade', kind: 'event', x: 17, y: 49, exits: ['cistern'], heat: 1,
      before: [tell('One wall, one strip of shadow, and Perrin already in the best part of it with three crates of melons. A line of Tonicats walks straight past, as if they knew somewhere better.')],
      first: { dust: 10 },
      choices: [
        { id: 'melon', label: 'Share a melon', outcomes: [{ chance: 100, hint: 'The team recovers 25% HP', text: 'Perrin cuts it into perfect slices, and charges you for one of them.', health: 0.25 }] },
        {
          id: 'carry', label: 'Carry the crates up to the kilns',
          outcomes: [
            { chance: 60, hint: 'Get paid', text: 'The apprentices pay in charms. Today a melon is worth more than a window.', reward: { shell: 1, dust: 20 } },
            { chance: 40, hint: 'It is further than it looks: heat +4', text: 'It is much further than it looks. Somebody has already eaten your melon when you get back.', heat: 4 },
          ],
        },
        {
          id: 'ask', label: 'Ask where the cats go',
          outcomes: [{
            chance: 100, hint: 'Learn something about the atoll', reveals: ['flue'],
            text: '"There is a seventh flue, past the black dunes. He never lights it. Coolest place on the atoll, so of course the cats have it." Perrin looks at you. "What? They tell me things."',
          }],
        },
      ],
    },
    {
      id: 'cistern', name: 'Potters\' Cistern', kind: 'spring', x: 31, y: 37, exits: ['garden', 'annealer'], heat: -3,
      before: [tell('A deep stone tank where the potters used to wash their hands. The water that is left comes up to your ankles, and it is wonderful.')],
      after: [tell('Boots, paws and fins all go in together. Nobody speaks for a while.')],
      first: { shell: 1, dust: 10 },
    },
    {
      id: 'garden', name: 'The Glass Roses', kind: 'battle', x: 33, y: 11, exits: ['annealer'], heat: 3,
      before: [tell('A garden of blown glass, made by somebody with very large hands and a great deal of patience. Something is grazing on it.')],
      after: [tell('Two roses broken. You leave the pieces where he will find them, so he will not think you hid it.')],
      fight: { quirks: ['hoarder'], grade: 'wild', level: 21, strength: 1.09, guard: 3, skillRank: 2, foes: [{ elements: ['stone'], tiers: [3, 6] }, { elements: ['ember', 'stone'], tiers: [3, 5] }, { elements: ['lumen'], tiers: [3, 5] }] },
      first: { draw: 1, reed: 2, dust: 20 }, repeat: { dust: 10 },
    },
    {
      id: 'annealer', name: 'The Annealing House', kind: 'camp', x: 46, y: 24, exits: ['rim'],
      before: [tell('Hot glass cracks if it cools too fast. So here it rests for days, and comes down a little at a time. There are benches. You could do the same.')],
      first: { shell: 1, pearl: 1 },
    },
    {
      id: 'rim', name: 'The Outer Rim', kind: 'rival', x: 54, y: 43, exits: ['annealer', 'shed', 'dunes'], heat: 2,
      before: [
        tell('From here you can see open water, and beyond it a blue line, very straight and much too high. You wait for it to move. It does not.'),
        say('juno', 'Do not ask me what that is.'),
        say('juno', 'Everyone on this atoll can see it from the kitchen, and nobody talks about it. Fight me, please. I would like to think about something else.'),
      ],
      after: [
        say('juno', 'He wants to turn all six kilns on it and melt it. He showed me the drawings. He was so proud of them.'),
        say('juno', 'There is a building at the bottom of it. With a light on. I mean, I should think there is. I am guessing.'),
      ],
      fight: { quirks: ['ringleader'], grade: 'trainer', level: 23, strength: 0.97, guard: 3, skillRank: 3, foes: [{ species: 'Gustray' }, { species: 'Halcyora' }, { species: 'Cairnox' }] },
      first: { draw: 2, shell: 2, dust: 30, shard: 6 }, repeat: { dust: 12 },
    },
    {
      id: 'shed', name: 'The Pattern Shed', kind: 'event', x: 66, y: 24, exits: ['coil'], heat: 1,
      before: [tell('A drawing covers the whole floor. Six kilns, one enormous lens, and a blue line at the far end. In the corner, very small: "Will it hurt?"')],
      first: { dust: 15 },
      choices: [
        { id: 'shutters', label: 'Open every shutter', outcomes: [{ chance: 100, hint: 'Heat -3', text: 'Sea air comes in. The corners of the drawing lift, as if it would like to leave.', heat: -3 }] },
        {
          id: 'pour', label: 'Help the apprentices pour',
          outcomes: [
            { chance: 60, hint: 'Get a share of the work', text: 'It comes out slightly crooked. They sign your name on it anyway.', reward: { pearl: 1, dust: 25 } },
            { chance: 40, hint: 'The mould cracks: the team loses 20% HP', text: 'Everybody jumps back in time. Nearly everybody.', health: -0.2 },
          ],
        },
      ],
    },
    {
      id: 'dunes', name: 'Black Sand Dunes', kind: 'battle', x: 65, y: 53, exits: ['sluice', 'flue'], heat: 2,
      before: [tell('The sand is ash and ground glass. It sings when you walk on it, and something underneath sings back.')],
      after: [tell('The song goes on without you, a little flat.')],
      fight: { quirks: ['coward'], grade: 'wild', level: 24, strength: 1.08, guard: 3, skillRank: 2, foes: [{ elements: ['stone'], tiers: [4, 6] }, { elements: ['spark'], tiers: [3, 6] }, { elements: ['stone', 'ember'], tiers: [3, 5] }] },
      first: { draw: 1, shell: 1, dust: 25 }, repeat: { dust: 12 },
    },
    {
      id: 'sluice', name: 'The Last Sluice', kind: 'spring', x: 78, y: 34, exits: ['coil', 'bank'], heat: -3,
      before: [tell('The one channel that still lets in the sea. It comes a cupful at a time, very cold, as if somebody were counting.')],
      after: [tell('You drink, and leave the gate open for whoever is next.')],
      first: { shell: 1, dust: 10 },
    },
    {
      id: 'coil', name: 'The Lightning Mast', kind: 'elite', x: 80, y: 9, exits: ['bank'], heat: 3,
      before: [tell('The mast feeds lightning to the bellows. The thing holding it up is not part of the mast, and it has just noticed you.')],
      after: [tell('The Coilossus sits down with a clang and looks at its own hands. It has been holding that up for days. Nobody had told it to stop.')],
      fight: { quirks: ['hoarder', 'ringleader'], weather: 'thunderhead', grade: 'elite', level: 25, strength: 1.02, guard: 3, skillRank: 3, foes: [{ species: 'Coilossus' }, { elements: ['spark'], tiers: [3, 5] }, { elements: ['ember'], tiers: [4, 6] }] },
      first: { draw: 2, shell: 2, pearl: 1, dust: 40, shard: 8 }, repeat: { dust: 16 },
    },
    {
      id: 'flue', name: 'The Seventh Flue', kind: 'hidden', x: 84, y: 55, exits: ['bank'], heat: -2, hidden: true,
      before: [tell('Built, swept, and never lit. Nineteen Tonicats look up from the cool brick. Not one of them gets up.')],
      first: { draw: 2, reed: 4, dust: 25, shard: 13 },
      choices: [
        { id: 'nap', label: 'Lie down with them', outcomes: [{ chance: 100, hint: 'Find a little something on the floor', text: 'One of them sits on you. You are not allowed to leave for an hour.', reward: { shell: 1, dust: 15 } }] },
        {
          id: 'soot', label: 'Reach up into the flue',
          outcomes: [
            { chance: 50, hint: 'Find what was hidden there', text: 'A tin box. Savings, and a child\'s drawing of a very big wave with a face. On the back: "Tobin, aged 7."', reward: { pearl: 1, dust: 40 } },
            { chance: 50, hint: 'Find soot', text: 'It turns out to be swept only as far up as the cats can see.' },
          ],
        },
      ],
    },
    {
      id: 'bank', name: 'The Banked Kiln', kind: 'camp', x: 91, y: 23, exits: ['furnace'],
      before: [
        tell('A kiln with its fire tucked in under the ash for the night. It is warm the way a kitchen is warm.'),
        say('tobin', 'You are the one who put my roses back. Sit, eat something. I still have to stop you, after. But eat something.'),
      ],
      first: { shell: 1, pearl: 1 },
    },
    {
      id: 'furnace', name: 'The Great Furnace', kind: 'warden', x: 93, y: 43, exits: [], heat: 3,
      before: [
        say('tobin', 'I was seven. It came up over there until there was no sky, and then it stopped. Everybody cheered. I have been looking at it ever since.'),
        say('tobin', 'I know glass. When a thing is held that hard for that long, it cracks. So I am going to melt it before it does.'),
        say('tobin', 'Mind Slagmaw when it glows white. It does not mean to.'),
      ],
      after: [
        tell('The furnace coughs up one warm cinder and lies down on it. All round the atoll, the kilns sigh and go dim.'),
        say('tobin', 'Heat it fast and it breaks. That is the first lesson. I teach it to children.'),
        say('juno', 'So what do you do with something that big?'),
        say('tobin', 'Same as any glass. You bring it down slowly. But that takes a lot of hands, and they all have to trust each other.'),
        tell('Out past the rim, the blue line is not quite as straight as it was this morning.'),
      ],
      fight: {
        grade: 'boss', level: 28, strength: 0.785, guard: 3, skillRank: 3, foes: [{ species: 'Slagmaw' }, { species: 'Kettlewren' }, { species: 'Kilnadillo' }],
        boss: { rule: 'forgeCycle', bulk: 4.6, guard: 5 },
      },
      first: { draw: 5, moon: 1, amber: 1, log: 1, shell: 4, pearl: 2, dust: 70, shard: 23 }, repeat: { dust: 32, shard: 2, notes: 1 },
    },
  ],
};
