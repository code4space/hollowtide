import { say, tell } from '../cast.js';
import type { Island } from '../islands.js';

// Ids reach the browser through the fog, so they name plants
export const LANTERNMIRE: Island = {
  id: 'lanternmire', name: 'Lanternmire', levels: [10, 18], start: 'alder',
  tagline: 'The lamps are going out one by one, and somebody in the fog is still awake.',
  aftermath: 'The lamps stay lit, and Nettie is asleep. A lamp went east on its own, and nobody has asked it why.',
  travel: { kind: 'fog', name: 'Fog', text: 'You can only make out the places next to you. Light a lamp, and the fog lifts from a whole stretch for good.' },
  nodes: [
    {
      id: 'alder', name: 'Black Water Landing', kind: 'battle', x: 4, y: 30, exits: ['sedge', 'rush'],
      before: [
        tell('The water is black, warm and perfectly flat. The fog begins where the ferry stops, as if they had agreed on it.'),
        say('perrin', 'There used to be a lamp on every post. I would steer by the lamps. Now I steer by bumping into things.'),
      ],
      after: [say('perrin', 'If you find a lamp that works, light it. And if you find Nettie, tell her to go to bed.')],
      fight: { grade: 'wild', level: 10, strength: 1.02, guard: 3, skillRank: 1, foes: [{ elements: ['bloom'], tiers: [2, 4] }, { elements: ['gloom'], tiers: [2, 4] }, { elements: ['venom'], tiers: [2, 4] }] },
      first: { draw: 1, shell: 2, dust: 15 }, repeat: { dust: 8 },
    },
    {
      id: 'sedge', name: 'First Lamp Post', kind: 'lamp', x: 17, y: 12, exits: ['osier', 'teasel'], lights: ['osier', 'teasel', 'hawthorn', 'juniper'],
      before: [tell('A lamp post, up to its knees in water. Somebody has tied a box of matches to it with ribbon, and a note that says "Please."')],
      after: [tell('It catches on the second match. The fog backs away as far as a house on stilts, like a cat that was leaving anyway.')],
      first: { dust: 10 },
    },
    {
      id: 'rush', name: 'Sunken Boardwalk', kind: 'battle', x: 18, y: 48, exits: ['teasel'],
      before: [tell('The boards lie a hand deep under still water. Things have moved in beneath them, and they were asleep.')],
      after: [tell('They swim off in good order. The last one turns round to give you a look.')],
      fight: { quirks: ['bodyguard'], grade: 'wild', level: 11, strength: 1.02, guard: 3, skillRank: 1, foes: [{ elements: ['venom'], tiers: [2, 4] }, { elements: ['venom', 'tide'], tiers: [2, 4] }, { elements: ['bloom'], tiers: [3, 4] }] },
      first: { draw: 1, shell: 1, dust: 20 }, repeat: { dust: 9 },
    },
    {
      id: 'osier', name: 'The Bottle Tree', kind: 'event', x: 32, y: 6, exits: ['hawthorn'],
      before: [tell('Somebody has hung hundreds of empty medicine bottles in a dead tree. They are humming, though there is no wind.')],
      first: { dust: 10 },
      choices: [
        {
          id: 'shake', label: 'Shake the tree',
          outcomes: [
            { chance: 55, hint: 'Find supplies', text: 'Most of the bottles are empty. Three of them are very much not.', reward: { shell: 1, dust: 15 } },
            { chance: 45, hint: 'Bad medicine: the team loses 15% HP', text: 'A cork pops. The smell arrives first, and the headache is close behind.', health: -0.15 },
          ],
        },
        {
          id: 'listen', label: 'Listen to the hum',
          outcomes: [{
            chance: 100, hint: 'Learn something about the mire', reveals: ['hazel'],
            text: 'One low note, from past the orchard, where nobody ever put a lamp. There is water moving over there. Nothing else in the mire is moving at all.',
          }],
        },
      ],
    },
    {
      id: 'teasel', name: 'Croaking Shallows', kind: 'battle', x: 32, y: 34, exits: ['hawthorn'],
      before: [tell('A hundred throats croak together. Then they stop together, which is worse.')],
      after: [tell('One croak, far away. Then another. It sounds a little like permission.')],
      fight: { quirks: ['coward'], weather: 'longDusk', grade: 'wild', level: 12, strength: 1.02, guard: 3, skillRank: 1, foes: [{ elements: ['gloom'], tiers: [3, 5] }, { elements: ['gloom', 'venom'], tiers: [2, 4] }, { elements: ['gloom', 'bloom'], tiers: [2, 4] }] },
      first: { draw: 1, shell: 1, dust: 15 }, repeat: { dust: 9 },
    },
    {
      id: 'hawthorn', name: 'House on Stilts', kind: 'camp', x: 45, y: 17, exits: ['juniper'],
      before: [tell('A bed, made, and never slept in. Fourteen cups of cold tea stand along the window, one for each night.')],
      first: { shell: 1 },
    },
    {
      id: 'juniper', name: 'One Dry Root', kind: 'rival', x: 53, y: 36, exits: ['hawthorn', 'tansy', 'moss'],
      before: [
        say('juno', 'I am not lost. The mire has been put in the wrong place.'),
        say('juno', 'Look at this post. The lamp is gone, but nothing broke it. Somebody undid four screws and left them in a row. Who steals that tidily?'),
        say('juno', 'There is one dry root here, and it is mine until somebody beats me.'),
      ],
      after: [
        say('juno', 'Sit, then. It was damp anyway.'),
        tell('You notice a gap in Juno\'s chart, far out to the east. It is not unfinished. It has a very neat edge.'),
        say('juno', 'That is just where I keep my thumb.'),
      ],
      fight: { grade: 'trainer', level: 13, strength: 1.04, guard: 3, skillRank: 1, foes: [{ species: 'Gustray' }, { species: 'Halcyora' }, { species: 'Cairnlet' }] },
      first: { draw: 2, shell: 2, dust: 25, shard: 5 }, repeat: { dust: 10 },
    },
    {
      id: 'tansy', name: 'Crooked Lamp', kind: 'lamp', x: 62, y: 13, exits: ['bryony', 'moss'],
      before: [tell('This post leans out over deep water. The lamp is still up there, just too far for tired arms.')],
      first: { dust: 10 },
      choices: [
        {
          id: 'climb', label: 'Climb out and light it',
          outcomes: [{
            chance: 100, hint: 'Costs the team 10% HP. The fog lifts from the drowned orchard for good', health: -0.1, reveals: ['moss', 'fennel', 'bryony', 'yarrow'],
            text: 'The post groans, and so do you. Then there is light on rows and rows of apple trees, standing in the water with the fruit still on.',
          }],
        },
        { id: 'dark', label: 'Leave it dark', outcomes: [{ chance: 100, hint: 'Save your strength. The fog stays', text: 'You go on with one hand out in front of your face.' }] },
      ],
    },
    {
      id: 'moss', name: 'Drowned Orchard', kind: 'battle', x: 67, y: 47, exits: ['fennel', 'hazel'],
      before: [tell('Apple trees, up to their elbows in black water. Something has been eating the windfalls, and it does not plan to share.')],
      after: [tell('An apple bobs over to you. Only one bite is missing.')],
      fight: { quirks: ['hothead'], weather: 'overgrowth', grade: 'wild', level: 14, strength: 0.98, guard: 3, skillRank: 1, foes: [{ elements: ['bloom'], tiers: [3, 5] }, { elements: ['venom'], tiers: [3, 5] }, { elements: ['bloom', 'gloom'], tiers: [3, 5] }] },
      first: { draw: 1, reed: 2, dust: 20 }, repeat: { dust: 10 },
    },
    {
      id: 'fennel', name: 'The Oil Shed', kind: 'event', x: 77, y: 32, exits: ['bryony', 'yarrow'],
      before: [tell('Rows of empty oil cans, each one marked with a night. A blanket, still folded. The sign on the door says "Back soon."')],
      first: { dust: 10 },
      choices: [
        { id: 'tea', label: 'Make tea and sit down', outcomes: [{ chance: 100, hint: 'The team recovers 25% HP', text: 'A note under the kettle says "Whoever you are, have something warm." You do as you are told.', health: 0.25 }] },
        {
          id: 'cans', label: 'Look behind the cans',
          outcomes: [
            { chance: 55, hint: 'Find something valuable', text: 'One can is not full of oil. It rattles, and it was well hidden from somebody very tired.', reward: { pearl: 1, dust: 20 } },
            { chance: 45, hint: 'The shelf tips: the team loses 20% HP', text: 'Forty cans come down together. It is loud, and then for a while it is louder.', health: -0.2 },
          ],
        },
      ],
    },
    {
      id: 'bryony', name: 'The Tree That Moved', kind: 'elite', x: 78, y: 8, exits: ['yarrow'],
      before: [tell('There was no tree here a moment ago. Now there is a very old one, with a hollow face and a lantern in its branches, exactly in the way.')],
      after: [tell('The Mangrave picks up its roots, one at a time, and lets you by. It hangs the lantern on a low branch, where you can reach.')],
      fight: { quirks: ['bodyguard'], grade: 'elite', level: 16, strength: 0.9, guard: 3, skillRank: 1, foes: [{ species: 'Mangrave' }, { elements: ['gloom'], tiers: [3, 5] }, { elements: ['bloom', 'venom'], tiers: [3, 5] }] },
      first: { draw: 2, shell: 2, pearl: 1, dust: 30, shard: 7 }, repeat: { dust: 14 },
    },
    {
      id: 'hazel', name: 'Lightless Channel', kind: 'hidden', x: 81, y: 53, exits: ['yarrow'], hidden: true,
      before: [tell('No lamp, no post, no note. Only a current, so slow that you have to hold your hand quite still to feel it.')],
      first: { draw: 2, reed: 4, dust: 20, shard: 11 },
      choices: [
        { id: 'drift', label: 'Let it carry you', outcomes: [{ chance: 100, hint: 'Find a little on the way', text: 'It takes you gently east, towards the open sea, as if something out there were drinking.', reward: { shell: 1, dust: 10 } }] },
        {
          id: 'reach', label: 'Feel along the bottom',
          outcomes: [
            { chance: 50, hint: 'Find something the mire has kept', text: 'A brass valve with a little moon stamped on it, and a purse somebody must have cried about.', reward: { pearl: 1, dust: 35 } },
            { chance: 50, hint: 'Find mud', text: 'Mud. Warm mud. Something in the mud says "excuse me", or you hope that is what it says.' },
          ],
        },
      ],
    },
    {
      id: 'yarrow', name: 'Last Dry Plank', kind: 'camp', x: 90, y: 25, exits: ['larch'],
      before: [
        tell('Three lights hang in the fog ahead, high up and close together. They are breathing.'),
        say('juno', 'I came in by your lamps. It was nearly pleasant. If that thing poisons somebody, cure them quickly. It feeds on it.'),
      ],
      first: { shell: 1, pearl: 1 },
    },
    {
      id: 'larch', name: 'The Lily Bed', kind: 'warden', x: 93, y: 45, exits: [],
      before: [
        say('nettie', 'Shh. Please. If we are quiet, we might hear it coming.'),
        say('nettie', 'The tide has never been out this long. It must be lost. So I took the lamps down and hung them up there, where it can see them from far away.'),
        say('nettie', 'I only have to stay awake until it finds us. Fourteen nights is not so many. Please do not knock the lamps.'),
      ],
      after: [
        tell('Murkmother folds up like a wet umbrella and starts to snore. The three lamps swing above it. None of them goes out.'),
        tell('Nettie unhooks one to get a better look at you. Her hands shake, and it drops into the water. It floats. Then it slides away east, all by itself.'),
        say('nettie', 'Still water does not do that.'),
        say('nettie', 'It is not lost, is it? Something is keeping it.'),
        say('juno', 'Go to bed, Nettie. We will watch your lamps.'),
        tell('Juno keeps the watch until morning, and spends all of it looking at the neat blank place on the chart.'),
      ],
      fight: {
        grade: 'boss', level: 18, strength: 0.92, guard: 3, skillRank: 2, foes: [{ species: 'Murkmother' }, { species: 'Lurelet' }, { species: 'Toadstork' }],
        boss: { rule: 'creepingSpores', bulk: 3, guard: 5 },
      },
      first: { draw: 4, moon: 1, amber: 1, log: 1, shell: 3, pearl: 2, dust: 60, shard: 21 }, repeat: { dust: 28, shard: 2, notes: 1 },
    },
  ],
};
