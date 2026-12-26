import { oneChain } from './goals/index.js';
import { BROKE, CHAINED, COMPARED, FELLED, GUARDED, HEALED, HELD, HURT, SAVED, SET_OFF, WEAK } from './notices.js';
import { came, page, unmarked, use, type Drill } from './types.js';

const [KILNADILLO, CINDERKID, KETTLEWREN, CRAGNAW, CAIRNLET] = ['a0', 'a1', 'a2', 'b0', 'b1'] as const;
// Low enough for a Set Up to work, too high for a crit
const LUCKY = 0.25;

export const together: Drill = {
  teaches: ['Full Crew and Set Up', 'Reactions and Chains', 'Whose ultimate it should be'],
  team: [{ name: 'Kilnadillo', level: 12, speed: 130 }, { name: 'Cinderkid', level: 14, speed: 120 }, { name: 'Kettlewren', level: 13, speed: 110 }],
  foes: [{ name: 'Cragnaw', level: 14, guard: 2, stout: 2.72 }, { name: 'Cairnlet', level: 12, stout: 1.7 }],
  momentum: 60, theirMomentum: 0,
  plans: {
    1: { [CRAGNAW]: { does: 'undermine', at: KETTLEWREN, danger: 'high' }, [CAIRNLET]: { does: 'attack', at: KILNADILLO } },
    2: { [CRAGNAW]: { does: 'undermine', at: KETTLEWREN, danger: 'high' }, [CAIRNLET]: { does: 'screeFall', at: CINDERKID, danger: 'medium' } },
    3: { [CRAGNAW]: { does: 'attack', at: KETTLEWREN, danger: 'medium' }, [CAIRNLET]: { does: 'attack', at: CINDERKID } },
  },
  beats: [
    {
      title: 'One leaves something', luck: LUCKY,
      pages: [
        page('perrin', 'One of each role: that is a Full Crew, and all of them are 8% better at everything.', 'bonuses'),
        page('moth', 'And they all like fire! That is Set Up. Any hit can leave a burn, even one that is only a rock.', 'bonuses'),
        page('perrin', 'All three act before Cragnaw does. Look who it is after.', ['sign', CRAGNAW]),
      ],
      asks: {
        task: 'Start with Scree Fall on the foe that has to be stopped',
        does: 'screeFall', to: [CRAGNAW], not: { [CAIRNLET]: 'Cairnlet is only waiting. The big sign is over Cragnaw, and it points at Kettlewren.' },
        refusal: 'That would spread your three turns out. Scree Fall chips a shield, so begin with that.',
      },
      result: () => came('Set Up', 'A rock, and it burns. Nobody cast that: this crew is built around fire, so any hit may leave it.'),
    },
    {
      title: 'One makes use of it',
      pages: [page('perrin', 'Cinderkid has three moves for this. The number over Cragnaw changes with each of them.', ['unit', CRAGNAW])],
      asks: {
        task: 'Choose the skill that gets the most out of the burn',
        does: 'stoke', to: [CRAGNAW], not: { [CAIRNLET]: 'Nothing burns on Cairnlet. Stay with the one that is on fire.' },
        or: {
          headlong: 'Strong anywhere, and it costs health. One of the others is made for a target that burns. Compare the numbers.',
          kindlebrand: 'That is for lighting a fire. This one is lit already. Compare the numbers.',
        },
        refusal: 'It will not burn for long. Use a skill that likes that.',
      },
      result: (told) => came('Made for it', 'Stoke is 80% harder on a burning target. And as the second skill on one foe, it was a Chain: 12% more.', [
        ['Stoke, on the burn', told.dealt(CRAGNAW)],
        ['Headlong', told.had({ action: use('headlong', CRAGNAW) }).dealt(CRAGNAW)],
        ['Stoke, without it', told.had({ before: unmarked }).dealt(CRAGNAW)],
      ]),
    },
    {
      title: 'One sets it off',
      pages: [
        page('moth', 'Wind on a fire! Whoosh! That is a reaction, and this one is called Wildfire.', ['card', 'squallDive']),
        page('perrin', 'It is the third link of the Chain as well. From the third on, a link cracks a shield. Cragnaw has one.', ['guard', CRAGNAW]),
      ],
      asks: {
        task: 'Use Squall Dive where it causes Wildfire',
        does: 'squallDive', to: [CRAGNAW], not: { [CAIRNLET]: 'No fire there, so it would only be wind. Put it where something burns.' },
        refusal: 'Later, maybe. Now there is a fire, a Chain, and a last shield, and Squall Dive is good for all three.', unaided: true,
      },
      result: (told) => came('Wildfire', 'It broke Cragnaw before the blow, and the fire jumped to Cairnlet. All three of you did that.', [
        ['Wildfire, third link', told.dealt(CRAGNAW)],
        ['Only wind', told.had({ action: use('squallDive', CAIRNLET) }).dealt(CAIRNLET)],
      ]),
    },
    {
      title: 'Whose moment?',
      pages: ({ forecast }) => [
        page('perrin', 'All of that filled the bar. One ultimate, for one of the three, and then it is empty.', 'momentum'),
        page('perrin', 'Kilnadillo could take it now, and Cinderkid is up next. This is what each would do to Cragnaw.', ['card', 'ultimate'], [
          { label: 'Kilnadillo', value: forecast('ultimate', CRAGNAW) }, { label: 'Cinderkid', value: forecast('ultimate', CRAGNAW, CINDERKID) },
        ]),
      ],
      asks: {
        task: 'Keep the bar for Cinderkid: do something else with this turn',
        does: 'attack',
        or: { ultimate: 'You could. But it empties the bar, and Cinderkid would make far more of it, one turn from now.' },
        refusal: 'Attack will do. It only has to leave the bar alone.',
      },
      result: () => came('Patience', 'The bar belongs to the team, not to whoever happens to be up. It can wait for the right one.'),
    },
    {
      title: 'The big one',
      pages: [page('perrin', 'Cinderkid, then. Choose it, and look at both foes before you say where.', ['card', 'ultimate'])],
      asks: {
        task: 'Use the ultimate on the foe it fells',
        does: 'ultimate', to: [CRAGNAW], not: { [CAIRNLET]: 'It would hurt, and Cairnlet would get up again. Over one of them it says "Fells".' },
        refusal: 'The bar is full and Cinderkid is up. This is the moment you kept it for.',
      },
      fells: [CRAGNAW],
      result: (told) => came('Worth the wait', 'The one with the big sign is gone, and its turns with it.', [
        ['Red Hot Exit', told.dealt(CRAGNAW)],
        ['Open the Kiln', told.before.forecast('ultimate', CRAGNAW, KILNADILLO)],
      ]),
    },
  ],
  free: {
    title: 'Three heads', turns: 4, luck: LUCKY, sets: (stage) => stage.refresh(),
    pages: [page('perrin', 'Everybody has their breath back, and four turns are yours. Show me one Chain, without me telling you how.', ['unit', CAIRNLET])],
    goal: oneChain({ hint: page('perrin', 'An Attack is no link, only skills are. When the first of you has used one on Cairnlet, the next does the same.', ['unit', CAIRNLET]) }),
    notices: [SAVED, FELLED, BROKE, HELD, SET_OFF, CHAINED, HEALED, HURT, GUARDED, WEAK, COMPARED],
  },
};

