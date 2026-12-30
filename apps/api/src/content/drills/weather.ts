import { withTheSky } from './goals/index.js';
import { BROKE, COMPARED, FELLED, GUARDED, HEALED, HELD, HURT, LIFTED, SAVED, WEAK } from './notices.js';
import { came, page, under, type Drill } from './types.js';

const [BUCCANOTTER, CUMULAMB, CINDERKID, FLOELING] = ['a0', 'a1', 'b0', 'b1'] as const;
const HEAT = { id: 'kilnHeat', rounds: 3 } as const;

export const weather: Drill = {
  teaches: ['Reading the sky', 'Bringing your own', 'What it does for them'],
  team: [{ name: 'Buccanotter', level: 12, speed: 130 }, { name: 'Cumulamb', level: 14, speed: 100 }],
  foes: [{ name: 'Cinderkid', level: 17, speed: 110, stout: 1.95 }, { name: 'Floeling', level: 14, speed: 80 }],
  weather: 'kilnHeat',
  momentum: 0, theirMomentum: 0,
  plans: {
    1: { [CINDERKID]: { does: 'kindlebrand', at: CUMULAMB, danger: 'high' }, [FLOELING]: { does: 'defend' } },
    2: { [CINDERKID]: { does: 'headlong', at: BUCCANOTTER, danger: 'high' }, [FLOELING]: { does: 'attack', at: BUCCANOTTER, danger: 'medium' } },
    3: { [CINDERKID]: { does: 'attack', at: CUMULAMB }, [FLOELING]: { does: 'attack', at: CUMULAMB, danger: 'medium' } },
    4: { [CINDERKID]: { does: 'headlong', at: CUMULAMB, danger: 'high' }, [FLOELING]: { does: 'attack', at: BUCCANOTTER, danger: 'medium' } },
  },
  beats: [
    {
      title: 'Somebody else\'s sky',
      pages: [
        page('juno', 'I have charted this one. Kiln Heat: Ember and Stone hit 20% harder, whoever they belong to.', 'weather'),
        page('juno', 'So before anything else, look who here is glad about the weather.', 'weather'),
      ],
      asks: {
        task: 'Attack the foe this sky makes stronger',
        does: 'attack', to: [CINDERKID], not: { [FLOELING]: 'Floeling is Frost and Tide, and miserable in this. The heat is good for Ember. Who is that?' },
        refusal: 'Read the sky first. Then give a plain Attack to whoever it helps.', unaided: true,
      },
      result: (told) => came('That was the heat', 'Cinderkid hit back, with the weather behind it. And now Cumulamb is on fire as well.', [
        ['Under Kiln Heat', told.hit(CUMULAMB)],
        ['Under an empty sky', told.had({ before: under(null) }).hit(CUMULAMB)],
      ]),
    },
    {
      title: 'Change it',
      pages: [page('juno', 'Nobody has to put up with weather. Some Familiars bring their own, and Cumulamb is one of them.', ['unit', CUMULAMB])],
      asks: {
        task: 'Get Cumulamb out of this: Soft Landing, or Rain Share?',
        does: 'rainShare',
        or: { softLanding: 'In this heat every new barrier is 30% weaker, and the burn would go on. Change the sky, and both are gone.' },
        refusal: 'Do something about the sky first. Read what Cumulamb\'s cards bring.',
      },
      result: () => came('Spring Tide', 'The heat is over and the burn is out: nobody can burn in this. It lasts four rounds. Tide and Frost hit 20% harder now.'),
    },
    {
      title: 'Your sky',
      pages: [page('juno', 'Now it works for you, if you let it. Buccanotter is Tide and Gale, and only one of those likes rain.', 'weather')],
      asks: {
        task: 'Hit Cinderkid with the skill this sky lifts',
        does: 'boardingAction', to: [CINDERKID], not: { [FLOELING]: 'The right skill, but Floeling is Tide itself and hardly gets wet. Cinderkid does.' },
        or: { squallDive: 'Squall Dive is Gale. This sky lifts Tide and Frost. Look at the marks on the cards.' },
        refusal: 'A skill, and the one with the right element. The sky says which.', unaided: true,
      },
      result: (told) => came('Same move, other sky', 'You did not get any stronger. You only moved the weather.', [
        ['In Spring Tide', told.dealt(CINDERKID)],
        ['In Kiln Heat', told.had({ before: under(HEAT) }).dealt(CINDERKID)],
      ]),
    },
    {
      title: 'It rains on everybody',
      pages: [
        page('juno', 'Here is what people forget. Floeling is Tide and Frost, and this is its favourite day as well.', ['plate', FLOELING]),
        page('juno', 'New barriers are back to full strength, by the way.', ['card', 'softLanding']),
      ],
      asks: {
        task: 'Put Soft Landing on whoever Floeling is after',
        does: 'softLanding', to: [BUCCANOTTER], not: { [CUMULAMB]: 'Nobody is pointing at Cumulamb. Follow the sign over Floeling.' },
        refusal: 'Your sky helps Floeling too. Get somebody ready for that first.',
      },
      result: (told) => came('Ready for your own rain', 'A sky takes no sides. Bring one that helps you more than them.', [
        ['Buccanotter lost', told.lost(BUCCANOTTER)],
        ['Without Soft Landing', told.had({ action: { type: 'defend' } }).lost(BUCCANOTTER)],
      ]),
    },
  ],
  free: {
    title: 'Weather permitting', turns: 3,
    pages: [page('juno', 'Three turns in your own rain. Make use of it once. And look up before you choose a team, too: islands show their sky.', 'weather')],
    goal: withTheSky({ keeps: [CINDERKID], hint: page('juno', 'Two marks are on the sky, and one of them is on Buccanotter\'s cards as well. That is the move it helps.', 'weather') }),
    notices: [SAVED, FELLED, BROKE, HELD, LIFTED, HEALED, HURT, GUARDED, WEAK, COMPARED],
  },
};
