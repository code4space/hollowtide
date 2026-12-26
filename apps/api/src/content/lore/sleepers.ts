import type { Lore } from '../lore.js';

export const SLEEPERS: Record<string, Lore> = {
  harrowhull: {
    epithet: 'Still Has All Hands',
    size: '31 m, and nobody has counted the arms',
    diet: 'Fog, lost cargo, whatever sinks politely',
    habitat: 'Under the sand of Drybell Cay, inside what is left of the Harrow. The masts you can see from the pier are not where they were yesterday.',
    rumour: 'There is a wreck out on the flats of Drybell that has never once been in the same place twice. Put your ear to the hull. Something in there is breathing out.',
    origin: 'The Harrow went down with eleven people aboard. Ten were on the beach by morning, dry, wrapped in sailcloth, and could not say how. Something very large had come up under them in the dark and handed them in, one after another. Then it went back for the ship, to be thorough.',
    nature: 'It is the gentlest thing on five islands. In its sleep it still counts the bunks, and it is always ten. Wake it, and it will take you for the eleventh, and try to put you somewhere safe. It is much too strong for that.',
    gift: 'One arm drops the anchor, because that is what you do in a storm. One holds the hatch shut, because of the water. When it is truly frightened it pulls in the whole sea, to have everybody in one place.',
    growth: 'Isolde Brack was the eleventh. She had gone ashore to ring the bell, and so there was nobody on lookout. She has rung it to sleep every night since then, and has never told it why it is one short.',
    secrets: [
      {
        hint: 'There is a list nailed up inside the hull.',
        text: 'It is the crew list, in good ink, under glass. Ten names have a small round mark beside them, the size of a sucker. The eleventh has been rubbed until the paper is nearly through. That is not anger. That is somebody going over it with one finger, every night, in case it has changed.',
      },
      {
        hint: 'What does it do when Isolde comes down in person?',
        text: 'She did, in the end, on a grey morning, without the bell. She stood in front of the eye and said her own name. It thought about it. Then one arm came out of the sand, very slowly, and set a wet cap on her head, back to front. Eleven. It slept until Thursday.',
      },
    ],
    note: { by: 'isolde', text: 'It is not a monster. It is a night watch. I ought to know, I left it mine.' },
  },
};
