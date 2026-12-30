import { readyForSign } from './goals/index.js';
import { BROKE, COMPARED, FELLED, GUARDED, HELD, HURT, SAVED, WEAK } from './notices.js';
import { attack, came, page, use, type Drill } from './types.js';

const [KITELET, BRINEPUP, CINDERKID, QUARRAT] = ['a0', 'a1', 'b0', 'b1'] as const;
const LEVEL = 10;

export const turns: Drill = {
  teaches: ['Who acts next', 'The signs over foes', 'Weak spots and Guard'],
  team: [{ name: 'Kitelet', level: LEVEL }, { name: 'Brinepup', level: LEVEL }],
  foes: [{ name: 'Cinderkid', level: LEVEL, guard: 2, stout: 1.5 }, { name: 'Quarrat', level: LEVEL }],
  momentum: 0,
  plans: {
    1: { [CINDERKID]: { does: 'attack', at: BRINEPUP }, [QUARRAT]: { does: 'attack', at: BRINEPUP } },
    2: { [CINDERKID]: { does: 'headlong', at: KITELET, danger: 'high' }, [QUARRAT]: { does: 'attack', at: BRINEPUP } },
    3: { [QUARRAT]: { does: 'screeFall', at: BRINEPUP, danger: 'medium' } },
    4: { [CINDERKID]: { does: 'attack', at: BRINEPUP }, [QUARRAT]: { does: 'undermine', at: KITELET, danger: 'high' } },
  },
  beats: [
    {
      title: 'The rope',
      pages: [
        page('perrin', 'Two against two. Everybody gets one move, and then it is somebody else\'s turn.'),
        page('perrin', 'This rope is the order. Whoever hangs in front acts now, and then the next one along.', 'order'),
      ],
      asks: {
        task: 'Attack whoever acts right after Kitelet',
        does: 'attack', to: [CINDERKID], not: { [QUARRAT]: 'Quarrat hangs third on the rope. Who comes right behind Kitelet?' },
        refusal: 'Later. First find out who acts next, and give that one an Attack.',
      },
      result: (told) => came('A plain hit', `${told.dealt(CINDERKID)} damage, and then it was their turn. One move each, that is the whole trade.`),
    },
    {
      title: 'The soft spot',
      pages: [
        page('perrin', 'Brinepup is Tide. Behind "Weak", a plate shows the elements that one fears.', ['plate', CINDERKID]),
        page('perrin', 'Hit a weak spot, and a shield comes off its Guard as well.', ['guard', CINDERKID]),
      ],
      asks: {
        task: 'Attack the foe that fears Tide',
        does: 'attack', to: [CINDERKID], not: { [QUARRAT]: 'Quarrat does not mind water. Look for Tide behind "Weak" on their plates.' },
        refusal: 'A plain Attack is enough. What matters is who gets it.', unaided: true,
      },
      result: (told) => came('Weak spot', 'Half as much again, and one shield less. The same hit on Quarrat would only have been a hit.', [
        ['On Cinderkid', told.dealt(CINDERKID)],
        ['On Quarrat', told.had({ action: attack(QUARRAT) }).dealt(QUARRAT)],
      ]),
    },
    {
      title: 'The sign',
      pages: [
        page('perrin', 'The sign over a foe says what it will do this round, and to whom.', ['sign', CINDERKID]),
        page('perrin', 'Headlong, at Kitelet. That is nearly twice a plain hit, and Kitelet is made of paper.', ['unit', KITELET]),
      ],
      asks: {
        task: 'Get Kitelet ready for Headlong: Attack, or Guard?',
        does: 'defend', or: { attack: 'One more hit will not stop Cinderkid. It still has its turn, and Kitelet takes all of it.' },
        refusal: 'Not now. Headlong lands before Kitelet acts again.',
      },
      result: (told) => came('Ready for it', 'Guard put a barrier in the way. Health lost to Headlong:', [
        ['With Guard', told.lost(KITELET)],
        ['Without', told.had({ action: attack(CINDERKID) }).lost(KITELET)],
      ]),
    },
    {
      title: 'The last shield',
      pages: [
        page('perrin', 'Cinderkid has one shield left. Lose the last one, and it is Broken: no next turn.', ['guard', CINDERKID]),
        page('perrin', 'Skills hit harder than Attack. Then they rest for a while.', ['card', 'riptideCoil']),
      ],
      asks: {
        task: 'Use Riptide Coil on the foe it will Break',
        does: 'riptideCoil', to: [CINDERKID], not: { [QUARRAT]: 'Quarrat has all its shields, and no fear of water. Nothing would Break.' },
        refusal: 'Riptide Coil is Tide, and Cinderkid is down to its last shield. Now is the moment.', unaided: true,
      },
      result: (told) => came('Broken', `${told.dealt(CINDERKID)} damage, and the last shield is gone. Cinderkid loses its next turn.`),
    },
    {
      title: 'While it is down',
      pages: [page('perrin', 'Broken ones take 40% more, but only until their turn comes round.', ['unit', CINDERKID])],
      asks: {
        task: 'Use Loop where it does the most',
        does: 'loop', to: [CINDERKID], not: { [QUARRAT]: 'Quarrat will still be there next round. Cinderkid is only down now. Compare the numbers over them.' },
        refusal: 'Loop is the strongest thing Kitelet has ready. Spend it while Cinderkid is down.',
      },
      result: (told) => came('Good timing', 'Cinderkid sat out its turn, too. A Broken foe is the best moment to hit hard.', [
        ['On Broken Cinderkid', told.dealt(CINDERKID)],
        ['On Quarrat', told.had({ action: use('loop', QUARRAT) }).dealt(QUARRAT)],
      ]),
    },
  ],
  free: {
    title: 'Your turn', turns: 3,
    pages: [page('perrin', 'That was all of it. Three turns are yours. Once, I want to see you ready when a sign points at you.')],
    goal: readyForSign({
      task: 'Be ready once when a sign points at you',
      hint: page('perrin', 'When a face and a number hang over Kitelet, somebody is about to hit it. Guard then, and hit back afterwards.', ['unit', KITELET]),
      then: { [CINDERKID]: { does: 'attack', at: KITELET, danger: 'medium' }, [QUARRAT]: { does: 'attack', at: KITELET, danger: 'medium' } },
    }),
    notices: [SAVED, FELLED, BROKE, HELD, HURT, GUARDED, WEAK, COMPARED],
  },
};
