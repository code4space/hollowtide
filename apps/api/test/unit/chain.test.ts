import { describe, expect, it } from 'vitest';
import { speciesNamed } from '../../src/content/species.js';
import { CHAIN } from '../../src/engine/chain.js';
import { expectedDamage } from '../../src/engine/damage.js';
import type { BattleState } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';
import { MOMENTUM } from '../../src/engine/vitals.js';
import { act, attack, average, battle, cast, defend, dummy, fighter, hitsOn, only, passRound, say, slotOf, unit, unleash, until } from './combat-kit.js';

const brand = slotOf(speciesNamed('Slagbuck'), 1).id;
const swift = (spd: number) => fighter('Slagbuck', { spd });
// Three who know the same hit, and foes it neither favours nor fears
const crew = (terms: Parameters<typeof battle>[2] = {}) => battle([swift(900), swift(800), swift(700)], [dummy(2), dummy(1)], terms);
const play = (state: BattleState, ...moves: Parameters<typeof act>[1][]) => moves.reduce((step, move) => { const next = act(step.state, move); return { state: next.state, events: [...step.events, ...next.events] }; }, { state, events: [] as ReturnType<typeof act>['events'] });
const links = (state: BattleState, id = 'b0') => unit(state, id).chain?.links ?? 0;

describe('a chain', () => {
  it('grows with every teammate who hits the same foe with a skill in one round', () => {
    const { state, events } = play(crew(), cast(brand), cast(brand), cast(brand));
    expect(only(events, 'chain')).toEqual([{ t: 'chain', unit: 'b0', links: 2, by: 'a1' }, { t: 'chain', unit: 'b0', links: 3, by: 'a2' }]);
    expect(links(state)).toBe(3);
    expect(links(state, 'b1')).toBe(0);
  });
  it('makes each hit 12% stronger for each link before it', () => {
    const dealt = (before: number) => average(Array.from({ length: 60 }, (_, seed) => {
      let state = crew({ seed: seed * 7919 + 1 });
      for (let i = 0; i < 2; i++) {
        state = act(state, i < 2 - before ? defend : cast(brand)).state;
        // Burn, Guard and Momentum aside
        Object.assign(unit(state, 'b0'), { hp: 4000, status: null, guard: 3 });
      }
      return hitsOn(act(state, cast(brand)).events, 'b0')[0]!.amount;
    }));
    const alone = dealt(0);
    expect(dealt(1) / alone).toBeCloseTo(1 + CHAIN.each, 1);
    expect(dealt(2) / alone).toBeCloseTo(1 + CHAIN.each * 2, 1);
  });
  it('is part of the expected damage, up to three links', () => {
    const state = crew();
    const [me, foe] = [unit(state, 'a0'), unit(state, 'b0')];
    const at = (count: number, skilled = true, last = 'a1', side: 0 | 1 = 0) =>
      expectedDamage(state, me, { ...foe, chain: { round: state.round, side, links: count, last } }, { element: 'ember', power: 1, skilled });
    expect([1, 2, 3, 4, 9].map((count) => at(count) / at(0))).toEqual([1, 2, 3, 3, 3].map((count) => expect.closeTo(1 + count * CHAIN.each)));
    expect(at(3, false)).toBe(at(0));
    expect(at(3, true, 'a0')).toBe(at(0));
    expect(at(3, true, 'b1', 1)).toBe(at(0));
  });
  it('chips one more Guard and gives Momentum from the third link on', () => {
    const second = play(crew(), cast(brand), cast(brand));
    expect(unit(second.state, 'b0').guard).toBe(3);
    const third = act(second.state, cast(brand));
    expect(only(third.events, 'guard')).toEqual([{ t: 'guard', unit: 'b0', guard: 2 }]);
    expect(third.state.momentum[0] - second.state.momentum[0]).toBe(CHAIN.momentum);
  });
  it('chips only once, however many hits the skill has', () => {
    const state = battle([swift(900), swift(800), fighter('Buccanotter', { spd: 700, elements: ['gale'] })], [dummy(2), dummy(1)]);
    const two = play(state, cast(brand), cast(brand)).state;
    const step = act(two, cast(slotOf(speciesNamed('Buccanotter'), 2).id));
    expect(hitsOn(step.events, 'b0').length).toBeGreaterThanOrEqual(4);
    const [weak] = hitsOn(step.events, 'b0');
    expect(weak!.effect).toBe('normal');
    expect(unit(step.state, 'b0').guard).toBe(2);
    expect(only(step.events, 'chain')).toHaveLength(1);
  });
  it('takes no notice of plain attacks: they neither add, nor profit, nor break it', () => {
    const { state, events } = play(crew(), cast(brand), attack(), cast(brand));
    expect(only(events, 'chain')).toEqual([{ t: 'chain', unit: 'b0', links: 2, by: 'a2' }]);
    expect(links(state)).toBe(2);
    const lone = play(crew(), cast(brand), attack());
    expect(unit(lone.state, 'b0').chain).toMatchObject({ links: 1, last: 'a0' });
  });
  it('needs somebody else: two skills of one Familiar are one link', () => {
    const state = crew();
    unit(state, 'a0').extraTurn = true;
    const { state: after, events } = play(state, cast(brand), cast(slotOf(speciesNamed('Slagbuck'), 0).id));
    expect(only(events, 'chain')).toEqual([]);
    expect(links(after)).toBe(1);
  });
  it('ends with the round', () => {
    const state = passRound(play(crew(), cast(brand), cast(brand)).state).state;
    expect(battleView(state, 0, { id: 'x', mode: 'normal', version: 0, rewards: null, islandId: null }).units.find(({ id }) => id === 'b0')!.effects.chain).toBe(0);
    expect(only(act(state, cast(slotOf(speciesNamed('Slagbuck'), 0).id)).events, 'chain')).toEqual([]);
  });
  it('is one for each foe that an area move hits, and none for a hit that was slipped', () => {
    const state = battle([swift(900), dummy(800)], [dummy(2), dummy(1)]);
    state.momentum[0] = 100;
    const { events, state: after } = play(state, cast(brand, 'b1'), unleash('a1'));
    expect(only(events, 'chain')).toEqual([{ t: 'chain', unit: 'b1', links: 2, by: 'a1' }]);
    expect(links(after, 'b0')).toBe(1);
    const slippery = crew();
    unit(slippery, 'b0').conditions = [{ id: 'evasion', turns: 9, amount: 0.75, since: 0, by: 'b0' }];
    for (let seed = 1; seed <= 30; seed++) {
      const step = act({ ...structuredClone(slippery), rng: seed * 7919 }, cast(brand));
      expect(links(step.state)).toBe(only(step.events, 'miss').length ? 0 : 1);
    }
  });
  it('is not fed by commands, summons, assists or counters', () => {
    const state = crew({ commands: [['allHands'], null], ahead: { resolve: 3 } });
    const spoken = act(state, say('allHands', 'b0'));
    expect(links(spoken.state)).toBe(0);
    state.summons = [{ id: 'a0:shade', kind: 'shade', side: 0, by: 'a0', rounds: 2, boost: 1 }];
    const next = passRound(state);
    expect(only(next.events, 'damage').some(({ source }) => source === 'summon')).toBe(true);
    expect(only(next.events, 'chain')).toEqual([]);
    const proud = battle([swift(900)], [dummy(2), dummy(1)]);
    unit(proud, 'a0').conditions = [{ id: 'counter', turns: 9, amount: 1, since: 0, by: 'a0' }];
    const struck = act(act(proud, defend).state, attack('a0'));
    expect(hitsOn(struck.events, 'b0')).toMatchObject([{ source: 'counter' }]);
    expect(links(struck.state)).toBe(0);
  });
  it('belongs to one side, and the foes can build one as well', () => {
    const state = battle([dummy(1)], [swift(900), swift(800)]);
    const { events } = play(state, cast(brand, 'a0'), cast(brand, 'a0'));
    expect(only(events, 'chain')).toEqual([{ t: 'chain', unit: 'a0', links: 2, by: 'b1' }]);
  });
  it('shows on the foe and counts in the forecast', () => {
    const start = until(crew(), 'a1').state;
    const linked = play(crew(), cast(brand)).state;
    Object.assign(unit(linked, 'b0'), { hp: 4000, status: null });
    const look = (state: BattleState) => battleView(state, 0, { id: 'x', mode: 'normal', version: 0, rewards: null, islandId: null });
    expect(look(linked).units.find(({ id }) => id === 'b0')!.effects.chain).toBe(1);
    const damage = (state: BattleState, action: string) => look(state).forecast.find((entry) => entry.action === action && entry.target === 'b0')!.damage;
    expect(damage(linked, brand) / damage(start, brand)).toBeCloseTo(1 + CHAIN.each, 1);
    expect(damage(linked, 'attack')).toBe(damage(start, 'attack'));
  });
  it('never pays more Momentum than a Break', () => expect(CHAIN.momentum).toBeLessThan(MOMENTUM.break));
});
