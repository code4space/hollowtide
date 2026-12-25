import { describe, expect, it } from 'vitest';
import { DUEL_LEVEL, DUEL_ROUNDS, duelSetup, FORM_HELP, helpFor } from '../../src/content/duels.js';
import { SPECIES, speciesNamed } from '../../src/content/species.js';
import { applyAction, createBattle } from '../../src/engine/battle.js';
import { activeUnit } from '../../src/engine/rules.js';
import { powerRating } from '../../src/engine/stats.js';
import { battleView } from '../../src/engine/view.js';
import { pairUp, type Waiting } from '../../src/modules/duel/pairing.js';
import { ratingGain } from '../../src/modules/duel/rating.js';

const trio = () => ['Brinepup', 'Dewmote', 'Slagbuck'].map((name) => duelSetup(speciesNamed(name)));
const newDuel = (seed = 4) => createBattle({ seed, teams: [trio(), trio()], ai: [null, null], roundLimit: DUEL_ROUNDS }).state;

describe('fair teams', () => {
  it('gives every species the same total power, apart from the help of early forms', () => {
    const plain = SPECIES.map((species) => powerRating(duelSetup(species).stats) / helpFor(species));
    expect(Math.max(...plain) / Math.min(...plain)).toBeLessThan(1.02);
    for (const name of Object.keys(FORM_HELP)) expect(speciesNamed(name).evolvesTo.length, name).toBeGreaterThan(0);
    for (const species of SPECIES) if (!species.evolvesTo.length) expect(helpFor(species)).toBe(1);
    for (const species of SPECIES) {
      const { level, stats, skillRanks } = duelSetup(species);
      expect(level).toBe(DUEL_LEVEL);
      expect(Object.values(skillRanks).every((rank) => rank === 1)).toBe(true);
      expect(stats.hp).toBeGreaterThan(0);
    }
  });

  it('gives the young no help against grown ones, for their stats are even already', () => {
    const small = ['Brinepup', 'Dewmote', 'Cinderkid'].map((name) => duelSetup(speciesNamed(name)));
    const { state } = createBattle({ seed: 1, teams: [small, trio()], ai: [null, null] });
    expect(state.units.some(({ young }) => young)).toBe(false);
    expect(state.bonuses[0].some((label) => label.startsWith('Small Fry'))).toBe(false);
  });

  it.each([[4, [0, 1, 0, 1]], [6, [1, 0, 1, 0]]])('shares speed ties between equal sides, seed %i', (seed, turns) => {
    let state = newDuel(seed);
    const first: Record<number, number> = {};
    while (state.winner === null) {
      const unit = activeUnit(state)!;
      first[state.round] ??= state.units.find(({ id }) => id === state.order[0])!.side;
      state = applyAction(state, unit.side, { type: 'defend' }).state;
    }
    expect([first[1], first[2], first[3], first[4]]).toEqual(turns);
    expect(Object.keys(first)).toHaveLength(DUEL_ROUNDS);
  });
});

describe('what each side sees', () => {
  const see = (state = newDuel(), viewer: 0 | 1 = 0) => battleView(state, viewer, { id: 'x', mode: 'duel', version: 0, rewards: null, islandId: null });

  it('hides hands until they are played', () => {
    let state = newDuel();
    const { side } = activeUnit(state)!;
    const user = activeUnit(state)!;
    const viewer = side === 0 ? 1 : 0;
    const seen = () => see(state, viewer).units.find(({ id }) => id === user.id)!;
    expect(seen()).toMatchObject({ side: 1, skills: [], items: [], finisher: null });
    const view = see(state, side).units.find(({ id }) => id === user.id)!;
    const skill = view.skills.find(({ cooldownLeft }) => cooldownLeft === 0)!;
    const target = skill.target === 'enemy' ? see(state, side).units.find((unit) => unit.side === 1)!.id : user.id;
    state = applyAction(state, side, { type: 'skill', skillId: skill.id, target }).state;
    expect(seen().skills.map(({ id }) => id)).toEqual([skill.id]);
    expect(seen()).toMatchObject({ items: [], finisher: null });
  });
});

describe('rating', () => {
  it.each([[1000, 1000, 16], [1000, 1400, 29], [1400, 1000, 3], [2400, 1000, 1], [1000, 0, 0], [900, 5, 1]])('a %i beating a %i gains %i', (winner, loser, gain) => {
    expect(ratingGain(winner, loser)).toBe(gain);
  });
});

describe('pairing', () => {
  const wait = (playerId: string, rating: number, waited = 0, met: string[] = []): Waiting => ({ playerId, rating, species: [], since: 100_000 - waited * 1000, metToday: new Set(met) });
  const pairs = (...waiting: Waiting[]) => pairUp(waiting, 100_000).map((pair) => pair.map(({ playerId }) => playerId));

  it('picks the closest rating for whoever waited longest', () => {
    expect(pairs(wait('a', 1000, 5), wait('b', 1090), wait('c', 1010, 1))).toEqual([['a', 'c']]);
    expect(pairs(wait('a', 1000, 3), wait('b', 1400, 2), wait('c', 1010, 1), wait('d', 1420))).toEqual([['a', 'c'], ['b', 'd']]);
  });
  it('widens the gap with time', () => {
    expect(pairs(wait('a', 1000, 5), wait('b', 1300))).toEqual([]);
    expect(pairs(wait('a', 1000, 20), wait('b', 1300))).toEqual([['a', 'b']]);
  });
  it('avoids a rematch until the wait gets long', () => {
    expect(pairs(wait('a', 1000, 10, ['b']), wait('b', 1000, 10))).toEqual([]);
    expect(pairs(wait('a', 1000, 10), wait('b', 1000, 9, ['a']), wait('c', 1080))).toEqual([['a', 'c']]);
    expect(pairs(wait('a', 1000, 31, ['b']), wait('b', 1000, 2))).toEqual([['a', 'b']]);
  });
  it('leaves an odd one waiting', () => expect(pairs(wait('a', 1000), wait('b', 1000), wait('c', 1000))).toHaveLength(1));
});
