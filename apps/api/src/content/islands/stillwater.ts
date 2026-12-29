import { say, tell } from '../cast.js';
import type { Island } from '../islands.js';

export const STILLWATER: Island = {
  id: 'stillwater', name: 'The Standing Sea', levels: [39, 50], start: 'strand',
  tagline: 'Forty years ago, somebody told a wave to stop. He is still telling it.',
  aftermath: 'The tide came in. Then, because it could, it went out again.',
  travel: {
    kind: 'seals', needed: 3, name: 'Seals',
    text: 'The door to the machine opens for any three of the four tide seals, in any order. A seal you hold is yours to keep, even if you leave.',
  },
  nodes: [
    {
      id: 'strand', name: 'The Dry Harbour', kind: 'battle', x: 4, y: 30, exits: ['fleet', 'gallery'],
      before: [
        tell('You walk the last mile. Behind you the ferry sits on the sea bed, looking embarrassed.'),
        tell('Ahead is the wave. It fills the sky from one side to the other, blue and lit from inside. It does not make a sound.'),
      ],
      after: [say('perrin', 'Take your time. No, that was a joke. Please do not take your time.')],
      fight: { grade: 'wild', level: 39, strength: 1.1, guard: 3, skillRank: 3, foes: [{ elements: ['tide'], tiers: [4, 6] }, { elements: ['gloom'], tiers: [4, 6] }, { elements: ['tide', 'frost'], tiers: [4, 6] }] },
      first: { draw: 1, shell: 2, dust: 25 }, repeat: { dust: 13 },
    },
    {
      id: 'fleet', name: 'The Upright Fleet', kind: 'battle', x: 17, y: 11, exits: ['tally'],
      before: [tell('Forty ships stand on the sand exactly as they floated, sails up and lanterns out. Things from deep water live in the rigging now.')],
      after: [tell('Somebody has painted a date on every hull, and under each date the same word: "Sorry."')],
      fight: { quirks: ['coward', 'hothead'], grade: 'wild', level: 40, strength: 1.15, guard: 3, skillRank: 3, foes: [{ elements: ['gloom'], tiers: [4, 6] }, { elements: ['gloom', 'tide'], tiers: [5, 6] }, { elements: ['lumen'], tiers: [4, 6] }] },
      first: { draw: 1, shell: 2, dust: 30 }, repeat: { dust: 14 },
    },
    {
      id: 'gallery', name: 'The Model Room', kind: 'event', x: 18, y: 49, exits: ['tally'],
      before: [tell('The whole Archipelago under glass, every island the size of a plate. One of them has a thumbprint worn into the paint. It is where Juno grew up.')],
      first: { dust: 20 },
      choices: [
        { id: 'dust', label: 'Dust the glass', outcomes: [{ chance: 100, hint: 'Get a small thank you', text: 'Behind the case is a jar marked "For the cleaner". It has waited a long time for one.', reward: { shell: 1, dust: 15 } }] },
        {
          id: 'wind', label: 'Wind the model up',
          outcomes: [
            { chance: 50, hint: 'It gives something back', text: 'The little tides go in and out. A drawer slides open, as if it had been hoping somebody would ask.', reward: { pearl: 1, dust: 40 } },
            { chance: 50, hint: 'Nothing happens', text: 'It tries. You can hear it trying.' },
          ],
        },
        {
          id: 'count', label: 'Count the seals',
          outcomes: [{
            chance: 100, hint: 'Learn something about the seals', reveals: ['lamp'],
            text: 'Four. Three of them have doors. The last is a tiny lamp at the foot of a stair, behind the moon terraces, and a note beside it says "Nettie knows."',
          }],
        },
      ],
    },
    {
      id: 'tally', name: 'The Counting House', kind: 'camp', x: 33, y: 31, exits: ['terrace', 'glass', 'moon', 'crest', 'engine'],
      before: [
        tell('The walls are covered in tally marks, one for every day, in neat bundles of five. On the last wall they go shaky.'),
        say('orla', 'I checked them. He has not missed one. Nettie brought bread, Tobin brought the oven, and I brought a list. Three seals, any order, then the door.'),
      ],
      first: { shell: 2, pearl: 1 },
    },
    {
      id: 'terrace', name: 'The Moon Terraces', kind: 'battle', x: 32, y: 7, exits: ['tally', 'bell', 'lamp'],
      before: [tell('Stone steps, each one cut to the height of a different tide. The water left long ago. The creatures that waited for it did not.')],
      after: [tell('They settle on the lower steps, to wait some more.')],
      fight: { quirks: ['copycat', 'bodyguard'], weather: 'longDusk', grade: 'wild', level: 42, strength: 1.18, guard: 3, skillRank: 3, foes: [{ elements: ['lumen'], tiers: [4, 6] }, { elements: ['frost'], tiers: [3, 6] }, { elements: ['lumen', 'tide'], tiers: [5, 6] }] },
      first: { draw: 1, shell: 2, dust: 30 }, repeat: { dust: 15 },
    },
    {
      id: 'bell', name: 'The Bell Seal', kind: 'seal', x: 51, y: 14, exits: ['terrace', 'tally'],
      before: [
        say('isolde', 'I rang once, to see if the seal would open. It did. So did everything else.'),
        tell('A Strandelope steps out of the standing water, tall as a mast, and lowers its antlers.'),
      ],
      after: [
        say('isolde', 'One stroke. Not to call it, this time. Only to say that we are here.'),
        tell('The seal turns over in its socket, with a sound like a coin on a table.'),
      ],
      fight: { quirks: ['ringleader', 'bodyguard'], grade: 'elite', level: 44, strength: 0.98, guard: 3, skillRank: 3, foes: [{ species: 'Strandelope' }, { elements: ['tide'], tiers: [5, 6] }, { elements: ['lumen'], tiers: [4, 6] }] },
      first: { draw: 2, shell: 2, pearl: 1, dust: 40, shard: 7 }, repeat: { dust: 20 },
    },
    {
      id: 'lamp', name: 'The Lamp Seal', kind: 'seal', x: 47, y: 2, exits: ['terrace'], hidden: true,
      before: [
        tell('The stair goes down into the foot of the wave. There is water on both sides, standing up, with slow fish in it. Nettie is on the bottom step.'),
        say('nettie', 'I slept for nine hours. I had no idea it was so good.'),
      ],
      first: { draw: 1, reed: 4, dust: 25, shard: 11 },
      choices: [
        { id: 'dark', label: 'Put out the lamp and wait', outcomes: [{ chance: 100, hint: 'Take the seal. The team recovers 40% HP', text: 'Dark. Then lights come on inside the wave, thousands of them. "They were always there," says Nettie. The seal opens by itself.', health: 0.4 }] },
        {
          id: 'touch', label: 'Touch the water',
          outcomes: [
            { chance: 60, hint: 'Take the seal, and something the wave has kept', text: 'It lets your hand in up to the wrist, and gives something back. Then the seal opens, as if that were only polite.', reward: { pearl: 1, dust: 50 } },
            { chance: 40, hint: 'Take the seal. It is very cold: the team loses 25% HP', text: 'It is forty years cold. The seal opens. You think it might feel sorry for you.', health: -0.25 },
          ],
        },
      ],
    },
    {
      id: 'glass', name: 'The Glass Seal', kind: 'seal', x: 53, y: 47, exits: ['moon', 'engine'],
      before: [
        say('tobin', 'It has a crack, top to bottom. I can mend it, but somebody has to hold it still while it is hot. My hands are too big.'),
        say('tobin', 'If it is your third, the engine room is just behind it. You could go straight in. Or you could limp out past Juno.'),
      ],
      first: { shell: 1, dust: 25, shard: 5 },
      choices: [
        { id: 'hold', label: 'Hold it still', outcomes: [{ chance: 100, hint: 'Take the seal. Costs the team 30% HP', text: 'It takes as long as it takes. Tobin hums the whole time, so that you have something to be annoyed at.', health: -0.3 }] },
        {
          id: 'quick', label: 'Do it fast',
          outcomes: [
            { chance: 55, hint: 'Take the seal. Costs the team 10% HP', text: 'One breath, one twist, done. Tobin sits down rather suddenly.', health: -0.1 },
            { chance: 45, hint: 'Take the seal. It slips: the team loses 50% HP', text: 'It slips, and you catch it, because somebody has to. The seal is whole. You are a little less so.', health: -0.5 },
          ],
        },
      ],
    },
    {
      id: 'moon', name: 'The Moon Seal', kind: 'seal', x: 37, y: 53, exits: ['tally', 'glass'],
      before: [
        tell('A brass moon hangs over a locked dial. Juno has been standing in front of it for an hour.'),
        say('juno', 'It opens with a birthday. He used mine.'),
        say('juno', 'He is just up there. I have a speech, and it is terrible. Come on. Beat me, so I can stop practising it.'),
      ],
      after: [
        say('juno', 'Thank you. I have forgotten every word.'),
        tell('Juno turns the dial. A day, a month, a year. The moon drops one notch, and the seal opens.'),
      ],
      fight: { quirks: ['hoarder'], grade: 'trainer', level: 45, strength: 1.05, guard: 3, skillRank: 4, foes: [{ species: 'Stormanta' }, { species: 'Dolmenace' }, { species: 'Halcyora' }] },
      first: { draw: 1, shell: 2, reed: 2, dust: 35, shard: 7 }, repeat: { dust: 14 },
    },
    {
      id: 'crest', name: 'The Crest Walk', kind: 'elite', x: 67, y: 14, exits: ['kettle'], sealed: true,
      before: [tell('A thin iron walk runs along the face of the wave. You can see all the islands from here. They look very small, and very easy to drown.')],
      after: [tell('The Amethowl moves over on the rail to make room. It has been watching the islands too. Somebody ought to, it seems to think.')],
      fight: { quirks: ['copycat', 'ringleader'], grade: 'elite', level: 47, strength: 1.08, guard: 3, skillRank: 4, foes: [{ species: 'Amethowl' }, { elements: ['frost', 'lumen'], tiers: [5, 6] }, { elements: ['gloom'], tiers: [5, 6] }] },
      first: { draw: 2, shell: 2, pearl: 1, dust: 45, shard: 8 }, repeat: { dust: 21 },
    },
    {
      id: 'engine', name: 'The Long Engine', kind: 'battle', x: 69, y: 39, exits: ['kettle', 'lowtide'], sealed: true,
      before: [tell('Wheels taller than houses, all turning, all tired. Every part has been mended, and then the mends have been mended.')],
      after: [tell('You oil what you can reach. It sounds a little less like somebody climbing stairs.')],
      fight: { quirks: ['hoarder', 'hothead'], weather: 'springTide', grade: 'wild', level: 46, strength: 1.11, guard: 3, skillRank: 3, foes: [{ elements: ['gloom'], tiers: [5, 6] }, { elements: ['tide', 'frost'], tiers: [5, 6] }, { elements: ['spark', 'stone'], tiers: [5, 6] }] },
      first: { draw: 1, shell: 2, dust: 30 }, repeat: { dust: 15 },
    },
    {
      id: 'kettle', name: 'The Kettle Room', kind: 'camp', x: 83, y: 26, exits: ['wave'],
      before: [
        tell('One chair, one cup, and a kettle that has boiled for so long it has forgotten why.'),
        say('halden', 'Is that somebody for tea? How nice. I cannot turn round, I am afraid. Go on through and I will be rude to you properly.'),
        say('juno', 'He does not know it is me.'),
      ],
      first: { shell: 1, pearl: 2 },
    },
    {
      id: 'wave', name: 'The Held Tide', kind: 'warden', x: 93, y: 9, exits: [],
      before: [
        say('halden', 'It came over the edge of the world, and I said "stop". And it stopped. Nobody was more surprised than I was.'),
        say('halden', 'I know what it drinks. I know whose wells. But if I let go, it lands on all of you at once.'),
        say('juno', 'Grandad. It is Juno.'),
        say('halden', 'Juno is nine.'),
        tell('The wave turns its head. It has the ribs of old ships and a brass moon in its chest, and it is as tired as he is.'),
      ],
      after: [
        tell('Thalassar lies down along the horizon. Above it, the wall begins to lean.'),
        say('halden', 'I cannot let go. I have forgotten how it is done.'),
        say('tobin', 'Not all at once. Like glass. A little, and wait. A little, and wait.'),
        tell('There are seven handles on the great wheel. Five Wardens take one each, and then Juno. Everybody looks at you until you take the last.'),
        tell('Isolde counts. Nettie holds up the lamp. Orla reads out the number, and for once it is allowed to go down.'),
        say('halden', 'You have ink on your fingers.'),
        say('juno', 'So do you.'),
        tell('It takes all night. In the morning there is no wall. There is only the sea, grey and ordinary, coming in over the sand with its arms full of weed.'),
        tell('On Drybell, the pier gets its feet wet. In Lanternmire, the water leaves, and comes back. In a small room, somebody finally takes the kettle off.'),
        say('perrin', 'Well. There goes my excuse for being late.'),
        tell('The tide comes in. Then, because it can, it goes out again.'),
      ],
      fight: {
        grade: 'boss', level: 50, strength: 0.92, guard: 3, skillRank: 4, foes: [{ species: 'Thalassar' }, { species: 'Requimoth' }, { species: 'Pharoclaw' }],
        boss: { rule: 'heldTide', bulk: 4.2, guard: 5 },
      },
      first: { draw: 4, moon: 1, amber: 1, log: 1, shell: 4, pearl: 3, dust: 90, shard: 21 }, repeat: { dust: 40, shard: 3, notes: 1 },
    },
    {
      id: 'lowtide', name: 'Low Tide', kind: 'hidden', x: 84, y: 51, exits: ['kettle'], epilogue: true,
      before: [
        tell('A hatch in the engine room opens on a beach that was not here last month. It has already got crabs.'),
        tell('Halden sits on the wet sand with his trousers rolled up, watching the water go out. He flinches every time. Every time, it comes back.'),
        say('halden', 'Juno tells me this is normal.'),
      ],
      first: { moon: 1 },
      choices: [
        { id: 'sit', label: 'Sit with him', outcomes: [{ chance: 100, hint: 'The team recovers 50% HP', text: 'You watch eleven waves together. He says goodbye to each of them, politely, by number.', health: 0.5 }] },
        {
          id: 'comb', label: 'Walk along the tide line',
          outcomes: [
            { chance: 60, hint: 'Find what the sea has given back', text: 'Forty years of lost things, laid out in a neat line, as if the sea were sorry too.', reward: { pearl: 1, dust: 50 } },
            { chance: 40, hint: 'Find a button', text: 'One brass button with a moon on it. You know exactly who is going to be unbearable about this.', reward: { dust: 10 } },
          ],
        },
      ],
    },
  ],
};
