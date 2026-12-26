import { readyForSign } from './goals/index.js';
import { BROKE, COMPARED, FELLED, GUARDED, HELD, HURT, SAVED, UNLEASHED, WEAK } from './notices.js';
import { attack, came, page, type Drill } from './types.js';

const [KITELET, BRINEPUP, QUARRAT, SPORROW] = ['a0', 'a1', 'b0', 'b1'] as const;
const FULL = 100;

export const ultimates: Drill = {
  teaches: ['What fills the bar', 'Stopping theirs', 'An ultimate that is not about damage'],
  team: [{ name: 'Kitelet', level: 14, speed: 130 }, { name: 'Brinepup', level: 14, speed: 120 }],
  foes: [{ name: 'Quarrat', level: 16, guard: 2, speed: 100, stout: 1.5 }, { name: 'Sporrow', level: 12, speed: 90, stout: 1.5 }],
  momentum: 83, theirMomentum: FULL,
  plans: {
    1: { [QUARRAT]: { does: 'ultimate', danger: 'high' }, [SPORROW]: { does: 'attack', at: BRINEPUP } },
    2: { [QUARRAT]: { does: 'ultimate', danger: 'high' }, [SPORROW]: { does: 'attack', at: KITELET } },
  },
  beats: [
    {
      title: 'What fills it',
      pages: [
        page('juno', 'I timed it. An Attack gives 5 Momentum, a Guard 8, and a hit on a weak spot 12 on top.', 'momentum'),
        page('juno', 'At 100, one of you may do something enormous. You have 83.', 'momentum'),
      ],
      asks: {
        task: 'Fill the bar with this one turn',
        does: 'attack', to: [SPORROW], not: { [QUARRAT]: 'Quarrat does not fear Gale, so that makes 5. You need 17. Look for a weak spot.' },
        or: { defend: 'Guard makes 8, and you need 17. An Attack on a weak spot would do it.' },
        refusal: 'A skill hits harder, but only a plain Attack gives those first 5.', unaided: true,
      },
      result: () => came('Full', '5 for the Attack, 12 for the weak spot. The bar belongs to the team: whoever is up may use it.'),
    },
    {
      title: 'Theirs is full as well',
      pages: [
        page('juno', 'So is theirs. That is what the sign over Quarrat means, and it is meant for both of you.', ['sign', QUARRAT]),
        page('juno', 'Under Oath is no big hit. But it chips two shields. Count them.', ['card', 'ultimate']),
      ],
      asks: {
        task: 'Use Under Oath where it stops their ultimate',
        does: 'ultimate', to: [QUARRAT], not: { [SPORROW]: 'That would break Sporrow, true. But Sporrow only has a small sign. Whose blow has to be stopped?' },
        refusal: 'Quarrat would still bring the roof down. Your bar is full, and there is a use for it.',
      },
      result: (told) => came('Not today', 'Broken in the middle of it. An ultimate is not always for the damage. Lost by the two of you:', [
        ['As it was', told.lost(KITELET) + told.lost(BRINEPUP)],
        ['Without Under Oath', without(told.had({ action: attack(QUARRAT) }))],
      ]),
    },
  ],
  free: {
    title: 'Your big moment', turns: 3, sets: (stage) => stage.momentum(FULL),
    pages: [page('juno', 'Quarrat will try it again. I filled your bar, once. Stop it, floor it, or stand behind a Guard. Three turns.', ['sign', QUARRAT])],
    goal: readyForSign({
      foe: QUARRAT, task: 'Get ready once before Quarrat brings the roof down',
      hint: page('juno', 'It goes for both of you, every round, until somebody is ready for it. Guard needs no full bar.', ['sign', QUARRAT]),
      then: { [QUARRAT]: { does: 'ultimate', danger: 'high' }, [SPORROW]: { does: 'attack', at: KITELET } },
      upkeep: (stage) => stage.theirMomentum(FULL),
    }),
    notices: [SAVED, FELLED, BROKE, HELD, UNLEASHED, HURT, GUARDED, WEAK, COMPARED],
  },
};

function without(other: { lost(id: string): number }) { return other.lost(KITELET) + other.lost(BRINEPUP); }
