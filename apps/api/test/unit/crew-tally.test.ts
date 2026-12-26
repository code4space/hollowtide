import type { BattleEvent } from '@hollowtide/contracts';
import { describe, expect, it } from 'vitest';
import { natureOf } from '../../src/content/companions.js';
import { SPECIES, type Species } from '../../src/content/species.js';
import type { BattleState, Unit } from '../../src/engine/types.js';
import { withFeats } from '../../src/modules/battle/feats.js';
import { tallyOf } from '../../src/modules/battle/settle.js';

const member = (species: Species, at: number) => ({ id: `a${at}`, side: 0, speciesId: species.id, hp: 10, fainted: false }) as unknown as Unit;
const foe = (id: string, broken = false, hp = 10) => ({ id, side: 1, speciesId: 2101, hp, broken, fainted: hp <= 0 }) as unknown as Unit;
const fight = (crew: Species[], over: Partial<BattleState> = {}) =>
  ({ winner: 0, round: 4, ai: [null, 'trainer'], units: [...crew.map(member), foe('b0', false, 0)], feats: withFeats({ units: [] } as unknown as BattleState, []).feats, ...over }) as unknown as BattleState;
const crewOf = (fits: (species: Species, chosen: Species[]) => boolean) =>
  SPECIES.reduce<Species[]>((chosen, species) => (chosen.length < 3 && fits(species, chosen) ? [...chosen, species] : chosen), []);

describe('which kind of three won', () => {
  const tides = crewOf(({ elements }) => elements.includes('tide'));
  const fighters = crewOf(({ role, elements }, chosen) => role === 'Combat' && chosen.every((other) => !other.elements.some((element) => elements.includes(element))));
  const opinions = crewOf((species, chosen) => chosen.every((other) => natureOf(other) !== natureOf(species)));
  it('counts a crew for what it is', () => {
    expect(tallyOf('normal', fight(tides))).toMatchObject({ oneElementWins: 1 });
    expect(tallyOf('adventure', fight(fighters))).toMatchObject({ oneElementWins: 0, noSupportWins: 1 });
    expect(tallyOf('normal', fight(opinions))).toMatchObject({ threeNaturesWins: 1 });
    expect(tallyOf('normal', fight([tides[0]!, tides[0]!, tides[1]!]))).toMatchObject({ threeNaturesWins: 0 });
  });
  it('asks for three, and for a win', () => {
    expect(tallyOf('normal', fight(tides.slice(0, 2))).oneElementWins).toBeUndefined();
    expect(tallyOf('normal', fight(tides, { winner: 1 })).oneElementWins).toBeUndefined();
  });
  it('never sends its own scratch paper to the counters', () => {
    expect(Object.keys(tallyOf('normal', fight(tides)))).not.toContain('thisRound');
  });
});

describe('ways to win', () => {
  const reaction = (by: string) => ({ t: 'reaction', by, unit: 'b0', id: 'shatter', name: 'Shatter' }) as unknown as BattleEvent;
  const round = { t: 'round', round: 2 } as BattleEvent;
  const crack = { t: 'break', unit: 'b0', by: 'a0' } as BattleEvent;
  const field = (...foes: Unit[]) => ({ units: [member(SPECIES[0]!, 0), ...foes] }) as unknown as BattleState;
  it('two reactions in one round are a chain, also over several moves', () => {
    const first = withFeats(field(foe('b0')), [reaction('a0')]);
    expect(first.feats!.chainRounds).toBe(0);
    const second = withFeats(first, [reaction('a0'), reaction('a0')]);
    expect(second.feats!.chainRounds).toBe(1);
    expect(withFeats(second, [round, reaction('a0')]).feats!.chainRounds).toBe(1);
    expect(withFeats(second, [round, reaction('a0'), reaction('b0'), reaction('a0')]).feats!.chainRounds).toBe(2);
    expect(withFeats(field(foe('b0')), [reaction('b0'), reaction('b0')]).feats!.chainRounds).toBe(0);
  });
  it('sees when nobody over there has any Guard left', () => {
    const broken = (...foes: Unit[]) => withFeats(field(...foes), [crack]).feats!.allBroken;
    expect(broken(foe('b0', true), foe('b1', true))).toBe(1);
    expect(broken(foe('b0', true), foe('b1'))).toBe(0);
    expect(broken(foe('b0', true), foe('b1', true), foe('b2', false, 0))).toBe(1);
    expect(broken(foe('b0', true))).toBe(0);
    expect(withFeats(field(foe('b0', true), foe('b1', true)), []).feats!.allBroken).toBe(0);
  });
  it('counts answers to a habit, not the habit itself', () => {
    const deed = (unit: string, name: string) => ({ t: 'quirk', unit, deed: name }) as unknown as BattleEvent;
    const { feats } = withFeats(field(foe('b0')), [deed('b0', 'cools'), deed('b0', 'spills'), deed('b0', 'silenced'), deed('b0', 'grows'), deed('b0', 'steps')]);
    expect(feats!.habitsAnswered).toBe(3);
  });
});
