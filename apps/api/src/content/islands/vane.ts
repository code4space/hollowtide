import { say, tell } from '../cast.js';
import type { Island } from '../islands.js';

export const VANE: Island = {
  id: 'vane', name: 'The Vane Stacks', levels: [29, 38], start: 'quay',
  tagline: 'The wind has pointed the same way for nineteen days, and it is not the wind\'s idea.',
  aftermath: 'The wind changes its mind twice a day now. Orla has added a column for it.',
  travel: {
    kind: 'wind', start: 'west', name: 'Wind',
    text: 'Some bridges hold only in an east wind, others only in a west wind. Turn a vane to change it. You always set out in a west wind.',
  },
  nodes: [
    {
      id: 'quay', name: 'Foot of the Stacks', kind: 'battle', x: 4, y: 41, exits: ['lowvane', 'gulls'],
      before: [
        tell('The stacks go straight up, and the bridges between them hum. The wind has leaned one way for so long that the grass has given up.'),
        say('perrin', 'I will wait down here, where falling over is free.'),
      ],
      after: [tell('Far above, something huge and made of iron turns its head.')],
      fight: { grade: 'wild', level: 29, strength: 1.1, guard: 3, skillRank: 2, foes: [{ elements: ['gale'], tiers: [3, 5] }, { elements: ['spark'], tiers: [3, 5] }, { elements: ['gale', 'frost'], tiers: [3, 5] }] },
      first: { draw: 1, shell: 1, dust: 25 }, repeat: { dust: 12 },
    },
    {
      id: 'lowvane', name: 'The Low Vane', kind: 'vane', x: 16, y: 20, exits: ['gulls', 'kites', 'larder'], bridges: { kites: 'east', larder: 'west' },
      before: [tell('A copper arrow as long as a boat. The card beside it says "Do not touch. If you must touch, write it down."')],
      first: { dust: 10 },
      choices: [
        { id: 'east', label: 'Turn it to the east', outcomes: [{ chance: 100, hint: 'East wind: the bridge to the Kite Field holds', text: 'The arrow swings, and every bridge on the stacks changes its mind. You write it down.', wind: 'east' }] },
        { id: 'west', label: 'Turn it to the west', outcomes: [{ chance: 100, hint: 'West wind: the bridge to the Rain Larder holds', text: 'The arrow points where it has pointed for nineteen days. It looks a little let down.', wind: 'west' }] },
      ],
    },
    {
      id: 'gulls', name: 'The Windward Ledges', kind: 'battle', x: 21, y: 51, exits: ['lowvane', 'larder'], bridges: { larder: 'west' },
      before: [tell('Nests on every ledge, and every beak pointing into the wind. None of them likes to be walked behind.')],
      after: [tell('They turn back into the wind one after another, like pages.')],
      fight: { quirks: ['copycat'], grade: 'wild', level: 30, strength: 1.07, guard: 3, skillRank: 2, foes: [{ elements: ['gale'], tiers: [4, 6] }, { elements: ['gale', 'lumen'], tiers: [3, 5] }, { elements: ['gale'], tiers: [3, 5] }] },
      first: { draw: 1, shell: 1, dust: 25 }, repeat: { dust: 12 },
    },
    {
      id: 'kites', name: 'The Kite Field', kind: 'battle', x: 32, y: 7, exits: ['perch'],
      before: [tell('Forty kites on forty strings, each with a little cup and a dial. At least six of them are alive.')],
      after: [tell('You untangle the strings. One dial has read zero for a week, and somebody has drawn a small frown on it.')],
      fight: { quirks: ['bodyguard'], weather: 'thunderhead', grade: 'wild', level: 31, strength: 1.06, guard: 3, skillRank: 3, foes: [{ elements: ['spark'], tiers: [3, 6] }, { elements: ['gale'], tiers: [4, 6] }, { elements: ['spark', 'lumen'], tiers: [3, 5] }] },
      first: { draw: 1, shell: 2, dust: 30 }, repeat: { dust: 13 },
    },
    {
      id: 'larder', name: 'The Rain Larder', kind: 'event', x: 36, y: 35, exits: ['perch'],
      before: [tell('Jars of rain on long shelves, each with a neat label: "Tuesday, sharp." "Thursday, sulking." The newest shelf is empty.')],
      first: { dust: 15 },
      choices: [
        { id: 'tidy', label: 'Straighten the jars', outcomes: [{ chance: 100, hint: 'Get a small thank you', text: 'There is a card for this too. It says "For whoever straightens the jars." There is something taped to it.', reward: { shell: 1, dust: 10 } }] },
        {
          id: 'jar', label: 'Open the one marked "Saturday, do not"',
          outcomes: [
            { chance: 50, hint: 'Find something valuable', text: 'It is not rain at all. It is where she keeps the money.', reward: { pearl: 1, dust: 35 } },
            { chance: 50, hint: 'Get very wet', text: 'It was a big Saturday.' },
          ],
        },
        {
          id: 'log', label: 'Read the wind log',
          outcomes: [{
            chance: 100, hint: 'Learn something about the stacks', reveals: ['eye'],
            text: '"In a west wind, a ladder swings across from the High Vane. It is not on the plan. I do not go there." The word "not" is underlined twice, by somebody who goes there.',
          }],
        },
      ],
    },
    {
      id: 'perch', name: 'The Windbreak', kind: 'camp', x: 47, y: 19, exits: ['spindle', 'shelf'], bridges: { shelf: 'west' },
      before: [tell('Four walls and no wind. Your ears ring with the quiet. There is soup, and a card that gives the exact temperature of the soup.')],
      first: { shell: 1, pearl: 1 },
    },
    {
      id: 'spindle', name: 'The Middle Vane', kind: 'vane', x: 57, y: 5, exits: ['perch', 'crown'], bridges: { crown: 'east' },
      before: [tell('This arrow is oiled and quick. The chart on the wall shows nineteen days of wind. It is the same small arrow, nineteen times.')],
      first: { dust: 10 },
      choices: [
        { id: 'east', label: 'Turn it to the east', outcomes: [{ chance: 100, hint: 'East wind: the bridge to the Aurora Roost holds, the bridge to the Frost Shelf does not', text: 'You add a twentieth arrow to the chart. It looks very bold there.', wind: 'east' }] },
        { id: 'west', label: 'Turn it to the west', outcomes: [{ chance: 100, hint: 'West wind: the bridge from the Windbreak to the Frost Shelf holds', text: 'The arrow clicks into a groove that has been worn there for it.', wind: 'west' }] },
      ],
    },
    {
      id: 'shelf', name: 'The Frost Shelf', kind: 'battle', x: 56, y: 36, exits: ['perch', 'highvane', 'letters'], bridges: { perch: 'west', letters: 'east' },
      before: [tell('Nothing warm has blown here for days. The ice has grown sideways, the way the wind told it to.')],
      after: [tell('Behind you is a bridge that holds in a west wind. Ahead is one that holds in an east wind. Somebody thought this was funny.')],
      fight: { quirks: ['hoarder'], grade: 'wild', level: 33, strength: 1.1, guard: 3, skillRank: 3, foes: [{ elements: ['frost'], tiers: [3, 6] }, { elements: ['frost'], tiers: [3, 6] }, { elements: ['gale', 'stone'], tiers: [4, 6] }] },
      first: { draw: 1, reed: 2, dust: 30 }, repeat: { dust: 13 },
    },
    {
      id: 'highvane', name: 'The High Vane', kind: 'vane', x: 58, y: 54, exits: ['shelf', 'eye'], bridges: { eye: 'west' },
      before: [tell('Nobody oils this one. Somebody has pushed it round by hand, every day, and worn two footprints into the stone.')],
      first: { dust: 10 },
      choices: [
        { id: 'east', label: 'Push it to the east', outcomes: [{ chance: 100, hint: 'East wind: the bridge from the Frost Shelf to the Letter Room holds', text: 'It takes all of you. The footprints are smaller than yours.', wind: 'east' }] },
        { id: 'west', label: 'Push it to the west', outcomes: [{ chance: 100, hint: 'West wind: the bridge from the Frost Shelf back to the Windbreak holds', text: 'It goes easily this way. It has had practice.', wind: 'west' }] },
      ],
    },
    {
      id: 'crown', name: 'The Aurora Roost', kind: 'elite', x: 73, y: 9, exits: ['spindle', 'letters'], bridges: { spindle: 'east' },
      before: [tell('Green light lies over the rock like a blanket. Then the blanket opens its eyes.')],
      after: [tell('The Borealynx stretches in every colour there is and walks off across the empty air. It was never in your way. You were in its bed.')],
      fight: { quirks: ['copycat', 'hothead'], weather: 'longDusk', grade: 'elite', level: 35, strength: 0.96, guard: 3, skillRank: 3, foes: [{ species: 'Borealynx' }, { elements: ['frost'], tiers: [3, 6] }, { elements: ['gale', 'spark'], tiers: [5, 6] }] },
      first: { draw: 2, shell: 2, pearl: 1, dust: 45, shard: 9 }, repeat: { dust: 18 },
    },
    {
      id: 'eye', name: 'The Place With No Dials', kind: 'hidden', x: 79, y: 53, exits: ['letters'], hidden: true,
      before: [tell('The ladder swings over once, and you jump. At the top, the wind simply stops. There is a chair here, and a blanket, and nothing to read.')],
      first: { draw: 3, reed: 4, dust: 25, shard: 17 },
      choices: [
        { id: 'sit', label: 'Sit for a while', outcomes: [{ chance: 100, hint: 'The team recovers 35% HP', text: 'You can hear yourself breathe. It must be the only thing up here that she never wrote down.', health: 0.35 }] },
        {
          id: 'tin', label: 'Open the tin under the chair',
          outcomes: [
            { chance: 65, hint: 'Find what Orla put away', text: 'Lucky shells, lucky buttons, a lucky sock. Each one has a tag: "Tested. Does not work. Keep."', reward: { pearl: 1, dust: 40 } },
            { chance: 35, hint: 'The ladder swings back early: the team loses 25% HP', text: 'You all jump for it at once. Everyone gets there, in some order.', health: -0.25 },
          ],
        },
      ],
    },
    {
      id: 'letters', name: 'The Letter Room', kind: 'rival', x: 76, y: 31, exits: ['loft'],
      before: [
        tell('Four hundred and eighty letters, one for every month, pinned up in rows. Each gives a height, a weight and a date. Each is signed "H.S."'),
        tell('Juno is in front of the newest one. It has no numbers on it. It says "Tired today."'),
        say('juno', 'Do not say anything kind. Fight me first.'),
      ],
      after: [
        say('juno', 'Halden Sable. He sent me birthday cards with the height of the wave on the back. I thought everybody\'s grandad did that.'),
        say('juno', 'I told you I would find out who did this. I knew who did this. I was hoping to find somebody else.'),
        tell('Juno takes the last letter down, folds it small, and puts it in the chart case. You both look at the view for a bit.'),
      ],
      fight: { quirks: ['ringleader'], grade: 'trainer', level: 34, strength: 0.93, guard: 3, skillRank: 4, foes: [{ species: 'Stormanta' }, { species: 'Halcyora' }, { species: 'Dolmenace' }] },
      first: { draw: 2, shell: 2, dust: 35, shard: 8 }, repeat: { dust: 14 },
    },
    {
      id: 'loft', name: 'The Instrument Loft', kind: 'camp', x: 90, y: 20, exits: ['ironbird'],
      before: [
        tell('Dials from floor to ceiling, and all of them agree. Only one window is clean. It looks out on the blue line.'),
        say('juno', 'When the wind turns, slow ones go first. So bring somebody slow. I am being useful because I feel sick.'),
      ],
      first: { shell: 1, pearl: 2 },
    },
    {
      id: 'ironbird', name: 'The Iron Bird', kind: 'warden', x: 92, y: 42, exits: [],
      before: [
        say('orla', 'The wall has leaned four degrees since the tide stopped. I have put every wind I own against it, and it has leaned no further.'),
        say('orla', 'You have been turning my vanes. That cost us half a degree. I can show you the sum.'),
        say('orla', 'I do not need help. I checked.'),
      ],
      after: [
        tell('The iron bird puts its raised foot down, for the first time that anybody remembers. The wind drops. The wall stays where it is.'),
        say('orla', 'Nine days. That is how long it has left. I worked it out on the first morning, and I told nobody. There is no column for telling people.'),
        tell('Juno holds out the last letter. Orla reads it twice, looks for the units, and does not find any.'),
        say('orla', 'He should have written "help". I should have written back.'),
        tell('She puts on her coat. It still has the price on it.'),
      ],
      fight: {
        grade: 'boss', level: 38, strength: 0.84, guard: 3, skillRank: 3, foes: [{ species: 'Vanegloria' }, { species: 'Erminence' }, { species: 'Shiveryak' }],
        boss: { rule: 'turningWind', bulk: 6, guard: 5 },
      },
      first: { draw: 5, moon: 1, amber: 1, log: 1, shell: 4, pearl: 3, dust: 85, shard: 27 }, repeat: { dust: 36, shard: 3, notes: 1 },
    },
  ],
};
