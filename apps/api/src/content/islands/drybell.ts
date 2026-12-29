import { say, tell } from '../cast.js';
import type { Island } from '../islands.js';

export const DRYBELL: Island = {
  id: 'drybell', name: 'Drybell Cay', levels: [2, 9], start: 'landing',
  tagline: 'The tides have stopped, and the bell that counted them is ringing on its own.',
  aftermath: 'The bell is silent. Further out, something is still holding the tide.',
  nodes: [
    {
      id: 'landing', name: 'Drybell Landing', kind: 'battle', x: 8, y: 42, exits: ['tidepools', 'wreck'],
      before: [
        tell('Eleven days without a tide. The ferry scrapes over bare sand and stops short of the pier.'),
        say('perrin', 'Far as I go. Creatures keep washing up from the other islands, and they wake up scared. Mind the shallows.'),
      ],
      after: [say('perrin', 'You have a steady hand. There is an empty hut up the path if you need rest.')],
      fight: { welcoming: true, grade: 'wild', level: 2, strength: 0.85, guard: 2, skillRank: 1, foes: [{ elements: ['tide'], tiers: [1, 2] }, { elements: ['gale'], tiers: [1, 3] }] },
      first: { draw: 1, reed: 4, dust: 10 }, repeat: { dust: 5 },
    },
    {
      id: 'tidepools', name: 'Glass Tidepools', kind: 'battle', x: 22, y: 52, exits: ['hut'],
      before: [tell('The pools have not been refilled in days. Whatever lives here is guarding the last of the water.')],
      after: [tell('You top up the pools from your own flask. Something small splashes in thanks.')],
      fight: { welcoming: true, grade: 'wild', level: 3, strength: 0.86, guard: 2, skillRank: 1, foes: [{ elements: ['tide'], tiers: [1, 2] }, { elements: ['gale', 'bloom'], tiers: [1, 2] }, { elements: ['tide', 'stone'], tiers: [1, 2] }] },
      first: { draw: 1, shell: 1, dust: 15 }, repeat: { dust: 6 },
    },
    {
      id: 'wreck', name: 'The Patient Wreck', kind: 'event', x: 23, y: 27, exits: ['hut'],
      before: [tell('A cargo boat lies on its side, dry for the first time in forty years. The hold is open, and the beams are groaning.')],
      first: { dust: 10 },
      choices: [
        {
          id: 'hold', label: 'Climb into the hold',
          outcomes: [
            { chance: 60, hint: 'Find supplies', text: 'The crates are sealed in wax and still good.', reward: { shell: 1, dust: 12 } },
            { chance: 40, hint: 'A beam falls: the team loses 15% HP', text: 'A beam gives way. Everyone gets out, bruised.', health: -0.15 },
          ],
        },
        {
          id: 'log', label: 'Read the captain\'s log',
          outcomes: [{
            chance: 100, hint: 'Learn something about the island', reveals: ['stair'],
            text: 'The last page is a sketch of a stair cut under the bell tower, marked "dry at dead low water". The water has never been lower.',
          }],
        },
      ],
    },
    {
      id: 'hut', name: 'Netmender\'s Hut', kind: 'camp', x: 37, y: 41, exits: ['crossing'],
      before: [tell('A stove, dry blankets and a kettle somebody left warm. You can rest here and start again from here later.')],
      first: { reed: 3 },
    },
    {
      id: 'crossing', name: 'Rope Crossing', kind: 'rival', x: 49, y: 30, exits: ['kelp', 'cliffs'],
      before: [
        say('juno', 'Oh good, a rescue party of one. I have charted every tide in the Archipelago since I was nine, and I will be the one who finds out why they stopped.'),
        say('juno', 'This bridge holds one team at a time. Shall we settle who goes first?'),
      ],
      after: [
        say('juno', 'Fine. You first. Listen, though: the bell only rings when somebody pulls the rope. This is no fault in the sea. This is a person.'),
      ],
      fight: { grade: 'trainer', level: 5, strength: 0.76, guard: 3, skillRank: 1, foes: [{ species: 'Kitelet' }, { species: 'Dewmote' }, { species: 'Cairnlet' }] },
      first: { draw: 2, shell: 2, dust: 20, shard: 5 }, repeat: { dust: 8 },
    },
    {
      id: 'kelp', name: 'Standing Kelp', kind: 'battle', x: 59, y: 49, exits: ['belltower', 'stair'],
      before: [tell('With no water to hold it, the kelp should have fallen. It is still standing, and it is watching you.')],
      after: [tell('The stalks lean aside. Every one of them points at the tower.')],
      fight: { quirks: ['hothead'], weather: 'springTide', grade: 'wild', level: 6, strength: 0.84, guard: 3, skillRank: 1, foes: [{ elements: ['bloom'], tiers: [2, 3] }, { elements: ['tide'], tiers: [2, 3] }, { elements: ['stone', 'gloom'], tiers: [2, 3] }] },
      first: { draw: 1, shell: 1, dust: 20 }, repeat: { dust: 8 },
    },
    {
      id: 'cliffs', name: 'Gullwright Cliffs', kind: 'event', x: 62, y: 15, exits: ['belltower', 'stair'],
      before: [tell('A spring runs down the cliff into a stone basin. Above it, a nest is stuffed with shiny things that do not belong to a bird.')],
      first: { dust: 15 },
      choices: [
        { id: 'spring', label: 'Rest by the spring', outcomes: [{ chance: 100, hint: 'The team recovers 30% HP', text: 'Cold, clean and quiet. Everyone feels better.', health: 0.3 }] },
        {
          id: 'nest', label: 'Reach into the nest',
          outcomes: [
            { chance: 50, hint: 'Find something valuable', text: 'Under the buttons and bottle caps: something worth keeping.', reward: { pearl: 1, dust: 20 } },
            { chance: 50, hint: 'The owner objects: the team loses 20% HP', text: 'The owner comes home early, and it has friends.', health: -0.2 },
          ],
        },
      ],
    },
    {
      id: 'belltower', name: 'Tower Gate', kind: 'elite', x: 75, y: 26, exits: ['bellfoot'],
      before: [tell('Storm birds circle the gate, driven half mad by the ringing. They will not let anything past.')],
      after: [tell('The flock scatters inland. For a moment there is no sound at all. Then the bell starts again.')],
      fight: { quirks: ['ringleader'], grade: 'elite', level: 7, strength: 0.8, guard: 3, skillRank: 1, foes: [{ elements: ['gale'], tiers: [2, 4] }, { elements: ['spark'], tiers: [2, 3] }, { elements: ['gale'], tiers: [2, 3] }] },
      first: { draw: 2, shell: 2, pearl: 1, dust: 30, shard: 5 }, repeat: { dust: 12 },
    },
    {
      id: 'stair', name: 'Dead Water Stair', kind: 'hidden', x: 78, y: 51, exits: ['bellfoot'], hidden: true,
      before: [tell('The stair is exactly where the log said, slick with weed that has not dried. Halfway up, a door stands ajar.')],
      first: { draw: 2, reed: 4, shard: 10, dust: 20 },
      choices: [
        { id: 'climb', label: 'Keep climbing', outcomes: [{ chance: 100, hint: 'Reach the tower unseen', text: 'You come out inside the walls, and the storm birds never notice.' }] },
        {
          id: 'door', label: 'Look behind the door',
          outcomes: [
            { chance: 70, hint: 'Find the keeper\'s stores', text: 'Shelves of neat tins, each labelled with a date and a tide height. The last label is blank.', reward: { pearl: 1, dust: 25 } },
            { chance: 30, hint: 'The stair floods: the team loses 25% HP', text: 'Behind the door is the sea, or what is left of it. It is in a hurry.', health: -0.25 },
          ],
        },
      ],
    },
    {
      id: 'bellfoot', name: 'Foot of the Bell', kind: 'camp', x: 87, y: 39, exits: ['warden'],
      before: [
        tell('The ringing is so loud here that it stops being sound. You rest in the shelter of the wall.'),
        say('juno', 'I got here by the long way. Watch the rhythm: brace right before each toll, and put your barriers up early.'),
      ],
      first: { shell: 1, pearl: 1 },
    },
    {
      id: 'warden', name: 'The Dry Bell', kind: 'warden', x: 91, y: 14, exits: [],
      before: [
        say('isolde', 'Forty years I rang this bell because the tide came. Now I ring it so the tide will come.'),
        say('isolde', 'Your creatures are frightened of the sound? So is the sea. That is the point. Stand aside.'),
      ],
      after: [
        tell('The rope slips from her hands. The bell swings twice more on its own weight, and is still.'),
        say('isolde', 'Listen. You hear that? Nothing. I was so busy calling it that I never noticed something was holding it.'),
        say('juno', 'Holding it. As in, further out. I will need a bigger chart.'),
        tell('Far off the cay, a single wave rises, and does not break.'),
      ],
      fight: {
        grade: 'boss', level: 9, strength: 1, guard: 3, skillRank: 2, foes: [{ species: 'Tollgrim' }, { species: 'Cairnlet' }, { species: 'Dewmote' }],
        boss: { rule: 'tollingBell', bulk: 0.78, guard: 5 },
      },
      first: { draw: 4, moon: 1, amber: 1, log: 1, shell: 3, pearl: 2, dust: 60, shard: 20 }, repeat: { dust: 25, shard: 2, notes: 1 },
    },
  ],
};
