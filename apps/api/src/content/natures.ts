import type { CareAct, MoodId, NatureId } from '@hollowtide/contracts';

export interface Nature {
  name: string; text: string;
  // What it does for the team on an expedition
  knack: { name: string; text: string };
  // Acts it asks for more often
  wants: CareAct[];
  // Chance weights, content is always possible
  moods: Partial<Record<MoodId, number>>;
  // When the same thing comes round again
  bored: string;
}

export const NATURES: Record<NatureId, Nature> = {
  playful: {
    name: 'Playful', text: 'Everything is a game, and it has already started.', wants: ['play', 'practise'],
    knack: { name: 'Another Go', text: 'Once on each expedition, a bad turn at an event is played again.' },
    moods: { playful: 5, curious: 2, hungry: 2, sleepy: 1 }, bored: 'It plays along, but it has thought of a better game.',
  },
  shy: {
    name: 'Shy', text: 'Watches from the edge first. Being chosen by it takes a while, and lasts.', wants: ['talk', 'rest'],
    knack: { name: 'Nobody Saw Us', text: 'Foes start the first wild fight of an expedition with less Guard.' },
    moods: { curious: 2, sleepy: 2, hungry: 1 }, bored: 'It would like a little room now.',
  },
  curious: {
    name: 'Curious', text: 'Has to know what is in there. And behind it. And under it.', wants: ['gift', 'talk'],
    knack: { name: 'Nose First', text: 'On an expedition, sees one place further through the fog, and stops when something hidden is close.' },
    moods: { curious: 5, playful: 2, hungry: 1 }, bored: 'It knows how this one goes. It looks past you for something new.',
  },
  sleepy: {
    name: 'Sleepy', text: 'Moves when there is a reason. There is rarely a reason.', wants: ['rest', 'feed'],
    knack: { name: 'Quiet Places', text: 'The team gets some health back at every place without a fight.' },
    moods: { sleepy: 6, hungry: 2, content: 2 }, bored: 'One eye closes. The other one is thinking about it.',
  },
  mischievous: {
    name: 'Mischievous', text: 'Whatever is missing, it knows where that is.', wants: ['play', 'feed'],
    knack: { name: 'Full Pockets', text: 'Comes back from every find with a treat nobody asked about.' },
    moods: { playful: 4, hungry: 3, curious: 2 }, bored: 'It pretends to enjoy that, and takes your button.',
  },
  protective: {
    name: 'Protective', text: 'Stands between you and the door, the sea, and other people.', wants: ['practise', 'pet'],
    knack: { name: 'Stands in Front', text: 'Heat and accidents on an expedition cost the team half as much health.' },
    moods: { proud: 3, hungry: 2, content: 3 }, bored: 'It nods, and goes back to watching the door.',
  },
  affectionate: {
    name: 'Affectionate', text: 'Has decided about you. This cannot be appealed.', wants: ['pet', 'rest'],
    knack: { name: 'Walks Close', text: 'The whole team gains more affinity on an expedition.' },
    moods: { content: 5, playful: 2, sleepy: 1, hungry: 1 }, bored: 'It leans on you anyway. It is not about the act.',
  },
};
export const NATURE_IDS = Object.keys(NATURES) as NatureId[];

export const MOODS: Record<MoodId, { text: string; suits: CareAct[] }> = {
  content: { text: 'Quite happy where it is', suits: ['pet', 'talk'] },
  playful: { text: 'Cannot sit still', suits: ['play', 'practise'] },
  sleepy: { text: 'Ready to lie down', suits: ['rest'] },
  hungry: { text: 'Looking at your bag', suits: ['feed'] },
  curious: { text: 'Has noticed something', suits: ['gift', 'talk'] },
  proud: { text: 'Still thinking about that win', suits: ['practise', 'talk'] },
  shaken: { text: 'That last fight went badly', suits: ['pet', 'rest'] },
};
