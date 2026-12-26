import { oneGoodWord } from './goals/index.js';
import { BROKE, COMPARED, FELLED, GUARDED, HEALED, HEALED_LATE, HELD, HURT, SAVED, SPOKE, WEAK } from './notices.js';
import { came, page, use, without, type Drill } from './types.js';
import type { CommandId } from '@hollowtide/contracts';

const [BUCCANOTTER, THIMBLOOM, FIZZARD, QUARRAT] = ['a0', 'a1', 'b0', 'b1'] as const;

const COMMANDS: CommandId[] = ['press', 'brace', 'mend', 'gap'];

export const captain: Drill = {
  teaches: ['When to heal, and when to hit instead', 'Commands and Resolve', 'Answering a sign over everybody'],
  team: [{ name: 'Buccanotter', level: 12, guard: 1, health: 0.27 }, { name: 'Thimbloom', level: 12 }],
  foes: [{ name: 'Fizzard', level: 18, speed: 95, stout: 1.77 }, { name: 'Quarrat', level: 12, guard: 1, leads: true }],
  commands: COMMANDS,
  momentum: 0, theirMomentum: 100,
  plans: {
    1: { [QUARRAT]: { does: 'screeFall', at: BUCCANOTTER, danger: 'medium' }, [FIZZARD]: { does: 'attack', at: BUCCANOTTER, danger: 'high' } },
    2: { [FIZZARD]: { does: 'ultimate', danger: 'high' }, [QUARRAT]: { does: 'undermine', at: BUCCANOTTER, danger: 'high' } },
    3: { [FIZZARD]: { does: 'defend' }, [QUARRAT]: { does: 'attack', at: BUCCANOTTER, danger: 'medium' } },
    4: { [QUARRAT]: { does: 'screeFall', at: THIMBLOOM, danger: 'medium' } },
  },
  beats: [
    {
      title: 'A sliver',
      pages: ({ unit }) => [
        page('perrin', `Buccanotter has ${unit(BUCCANOTTER).hp} health left, and lost its turn as well.`, ['unit', BUCCANOTTER]),
        page('perrin', 'Now look who is next, and where that sign points.', ['sign', FIZZARD]),
      ],
      asks: {
        task: 'Use Nectar on the one who would not last the round',
        does: 'nectar', to: [BUCCANOTTER], not: { [THIMBLOOM]: 'Thimbloom is in good health. The sign points at Buccanotter, who has next to none.' },
        refusal: 'Fizzard gets its turn either way, and Buccanotter would not live to see yours. Heal first.',
      },
      result: (told) => {
        const { hp } = told.before.unit(BUCCANOTTER);
        return came('Still standing', `Fizzard hit for ${told.hit(BUCCANOTTER)}, and ${hp} would not have been enough. Heal before the blow: nobody can heal the fallen.`, [
          ['Health with Nectar', told.unit(BUCCANOTTER).hp],
          ['Without', Math.max(0, hp - told.lost(BUCCANOTTER))],
        ]);
      },
    },
    {
      title: 'Your word',
      pages: [
        page('perrin', 'This one is meant for everybody. Fizzard has three shields, so you cannot stop it in time.', ['sign', FIZZARD]),
        page('perrin', 'So say something. A command costs Resolve, and you gain one Resolve each round.', 'resolve'),
      ],
      asks: {
        task: 'Give the command that helps both of them through the blow',
        does: 'brace',
        or: {
          press: 'That makes them hit harder. The blow would land all the same, on both of them.',
          mend: 'That is good for one of them. The blow is meant for both.',
          gap: 'That is for one hit of your own. The blow would still land on both of them.',
        },
        refusal: 'Speak first. Buccanotter still has its whole turn afterwards.',
      },
      result: () => came('Heads down', 'The whole team takes 35% less until Buccanotter acts again. And it is still your turn.'),
    },
    {
      title: 'Still your turn',
      pages: [page('perrin', 'A command never costs the turn. Buccanotter is Tide, so look which of the two minds water.', ['plate', FIZZARD])],
      asks: {
        task: 'Attack the foe that fears Tide',
        does: 'attack', to: [FIZZARD], not: { [QUARRAT]: 'Quarrat does not mind water. The other plate says "Weak", and then Tide.' },
        refusal: 'Keep the big ones for when they finish something. A plain Attack, on the one that fears Tide.', unaided: true,
      },
      result: (told) => came('Two for one', `One command and ${told.dealt(FIZZARD)} damage, all in one turn.`),
    },
    {
      title: 'Heal, or hit',
      pages: ({ unit }) => [
        page('perrin', `Now Quarrat aims at Buccanotter as well. ${unit(BUCCANOTTER).hp} health will not carry two blows.`, ['sign', QUARRAT]),
        page('perrin', 'But Quarrat fears Bloom, and has a single shield left.', ['guard', QUARRAT]),
      ],
      asks: {
        task: 'Save Buccanotter: heal with Petal Shelter, or Attack Quarrat?',
        does: 'attack', to: [QUARRAT], not: { [FIZZARD]: 'Fizzard has shields to spare. Quarrat has one, and it fears Bloom.' },
        or: { petalShelter: 'A little health for each, and then both blows land. Look at Quarrat: one more weak hit, and its blow never comes.' },
        refusal: 'Two blows are on their way. Heal a little, or make one of them never come. Those are the two.', unaided: true,
      },
      result: (told) => came('One held, one stopped', 'Broken, Quarrat had no turn. Not every wound wants healing: sometimes it is better not to get it.', [
        ['Buccanotter now', told.unit(BUCCANOTTER).hp],
        ['With Petal Shelter instead', leftWith(told.had({ action: use('petalShelter', THIMBLOOM) }), told.before.unit(BUCCANOTTER).hp)],
        ['Without Hold the Line', leftWith(told.had({ before: without('braced') }), told.before.unit(BUCCANOTTER).hp)],
      ]),
    },
    {
      title: 'Before the second one',
      pages: ({ unit, forecast }) => [
        page('perrin', 'Fizzard never lights just one. The next goes off when its turn comes, unless it falls first.', ['unit', FIZZARD]),
        page('perrin', 'Boarding Action is the best Buccanotter has. Close, but Fizzard would live. Unless it hits harder.', ['card', 'boardingAction'], [
          { label: 'Boarding Action', value: forecast('boardingAction', FIZZARD) }, { label: 'Fizzard has', value: unit(FIZZARD).hp },
        ]),
      ],
      asks: {
        task: 'Spend your Resolve so that Buccanotter can finish Fizzard now',
        does: 'press',
        or: {
          mend: 'Some health for Buccanotter, and the next rocket takes more than that. End it before it goes off.',
          gap: 'Fizzard fears Tide anyway. A weak spot that is already there gets no weaker.',
        },
        refusal: 'Not yet. As it is, Fizzard would live through that. Speak first, then strike.',
      },
      result: () => came('Louder', 'Everybody hits 25% harder, for one turn each. Look at the numbers again.'),
    },
    {
      title: 'Finish it',
      pages: [page('perrin', 'The number over a foe is what the chosen move will do. "Fells" means what it says.', ['unit', FIZZARD])],
      asks: {
        task: 'Choose the move that fells Fizzard',
        does: 'boardingAction', to: [FIZZARD], not: { [QUARRAT]: 'Quarrat can wait. Fizzard is the one with the rocket.' },
        or: { attack: 'Not enough. Look at the number over Fizzard, and at the health it has left.', squallDive: 'That is Gale, and Fizzard shrugs it off. Compare the numbers.' },
        refusal: 'Buccanotter is still louder than usual. Strike while it lasts.',
      },
      fells: [FIZZARD],
      result: (told) => came('No second rocket', 'Two Resolve, and a whole round of theirs never happened.', [
        ['With Press the Attack', told.dealt(FIZZARD)],
        ['Without', told.had({ before: without('pressed') }).dealt(FIZZARD)],
        ['Fizzard had', told.before.unit(FIZZARD).hp],
      ]),
    },
  ],
  free: {
    title: 'Your word, your turn', turns: 3, sets: (stage) => stage.resolve(3),
    pages: [page('perrin', 'Three turns, and some Resolve from me. Say something once, at a moment when it changes something.')],
    goal: oneGoodWord({
      words: COMMANDS,
      hint: page('perrin', 'Who is hurt, and who is being aimed at? One command answers each of those. You have the Resolve.', 'resolve'),
      then: { [QUARRAT]: { does: 'attack', at: BUCCANOTTER, danger: 'medium' } },
    }),
    notices: [SAVED, FELLED, BROKE, HELD, HEALED, HEALED_LATE, HURT, GUARDED, SPOKE, WEAK, COMPARED],
  },
};

// Zero where it would have fallen
function leftWith(other: { lost(id: string): number; healed(id: string): number }, hp: number) {
  return Math.max(0, hp + other.healed(BUCCANOTTER) - other.lost(BUCCANOTTER));
}
