import { oneWeakSpot } from './goals/index.js';
import { BROKE, COMPARED, FELLED, GUARDED, HELD, HURT, SAVED, WEAK } from './notices.js';
import { attack, came, page, use, type Drill } from './types.js';

const [KITELET, BUCCANOTTER, CINDERKID, MANGRAVE] = ['a0', 'a1', 'b0', 'b1'] as const;
// One weak spot on top of another
const DOUBLE = 2.25;

export const elements: Drill = {
  teaches: ['Twice as weak', 'The element of a skill', 'Who should take which blow'],
  team: [{ name: 'Kitelet', level: 13, speed: 130 }, { name: 'Buccanotter', level: 12, speed: 120 }],
  foes: [{ name: 'Cinderkid', level: 15, stout: 2.2 }, { name: 'Mangrave', level: 6, guard: 2, stout: 1.2 }],
  momentum: 0, theirMomentum: 0,
  plans: {
    1: { [CINDERKID]: { does: 'attack', at: BUCCANOTTER }, [MANGRAVE]: { does: 'attack', at: KITELET } },
    2: { [CINDERKID]: { does: 'headlong', at: KITELET, danger: 'high' }, [MANGRAVE]: { does: 'attack', at: BUCCANOTTER } },
    3: { [CINDERKID]: { does: 'attack', at: KITELET, danger: 'medium' }, [MANGRAVE]: { does: 'attack', at: KITELET } },
  },
  beats: [
    {
      title: 'Twice as weak',
      pages: [
        page('moth', 'Kitelet is Gale. Mangrave is two things at once, Bloom and Gloom, and wind is bad for both!', ['plate', MANGRAVE]),
        page('perrin', 'Two weak spots at once multiply. It is a very big tree, and it will still feel that.', ['unit', MANGRAVE]),
      ],
      asks: {
        task: 'Attack the foe that Gale hurts twice over',
        does: 'attack', to: [MANGRAVE], not: { [CINDERKID]: 'Cinderkid is Ember. To that one, Gale is only a draught.' },
        refusal: 'A plain Attack will show it best. Pick the right one of the two.', unaided: true,
      },
      result: (told) => came('Two at once', 'More than double. Behind "Weak", a plate shows every element that one fears.', [
        ['On Mangrave', told.dealt(MANGRAVE)],
        ['With no weak spot', Math.round(told.dealt(MANGRAVE) / DOUBLE)],
      ]),
    },
    {
      title: 'What the card says',
      pages: [page('moth', 'Buccanotter is Tide AND Gale. A skill has its own element. It is on the card, I checked.', ['card', 'squallDive'])],
      asks: {
        task: 'Hit Cinderkid with the skill it fears',
        does: 'boardingAction', to: [CINDERKID], not: { [MANGRAVE]: 'Right skill, but Mangrave does not mind water. It drinks it.' },
        or: { squallDive: 'Squall Dive is Gale, and Ember does not mind that. Which of the two cards is Tide?' },
        refusal: 'Use one of the two skills that hit. Their elements are on the cards.', unaided: true,
      },
      result: (told) => came('The right card', 'It is not who throws it that counts, but what is thrown.', [
        ['Boarding Action', told.dealt(CINDERKID)],
        ['Squall Dive', told.had({ action: use('squallDive', CINDERKID) }).dealt(CINDERKID)],
      ]),
    },
    {
      title: 'The last shield',
      pages: [page('perrin', 'Every weak hit takes a shield. Look who has only one left.', ['guard', MANGRAVE])],
      asks: {
        task: 'Break somebody with Loop',
        does: 'loop', to: [MANGRAVE], not: { [CINDERKID]: 'Gale is no weak spot of Cinderkid, so its shields stay where they are.' },
        refusal: 'Loop is Gale and hits hard. It only needs the right target.', unaided: true,
      },
      result: () => came('Timber', 'Broken: no turn for Mangrave, and 40% more damage until it stands again.'),
    },
    {
      title: 'The other way round',
      pages: [
        page('perrin', 'Headlong, at Kitelet. That will hurt. But Tide beats Ember, so Ember barely scratches a Tide.', ['sign', CINDERKID]),
        page('moth', 'Feint! When Buccanotter does that, everybody HAS to look at Buccanotter.', ['card', 'feint']),
      ],
      asks: {
        task: 'Make Cinderkid hit the one who minds it least',
        does: 'feint',
        or: { attack: 'That leaves Headlong for Kitelet. You have somebody here who hardly feels fire.' },
        refusal: 'Damage can wait for a turn. First decide who takes that blow.',
      },
      result: (told) => came('Better you than me', 'An element shrugs off what it beats. Send the right one to take the blow.', [
        ['Buccanotter lost', told.lost(BUCCANOTTER)],
        ['Kitelet would have lost', told.had({ action: attack(CINDERKID) }).lost(KITELET)],
      ]),
    },
  ],
  free: {
    title: 'Look at the plates', turns: 3,
    pages: [page('moth', 'Your turn, three times! And I have hidden the numbers over them. You can read plates now, so read them!')],
    goal: oneWeakSpot({ keeps: [CINDERKID, MANGRAVE], hint: page('moth', 'Fine, here are the numbers again. Kitelet is wind, Buccanotter is water. Who has which one behind "Weak"?', ['plate', MANGRAVE]) }),
    notices: [SAVED, FELLED, BROKE, HELD, HURT, GUARDED, WEAK, COMPARED],
  },
};
