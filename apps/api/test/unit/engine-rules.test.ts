import { describe, expect, it } from 'vitest';
import type { BattleAction, BattleEvent, ItemId, Role } from '@hollowtide/contracts';
import { KITS } from '../../src/content/kits.js';
import { ELEMENT_SKILLS } from '../../src/content/skills.js';
import { speciesNamed } from '../../src/content/species.js';
import { applyAction, createBattle, ROUND_LIMIT } from '../../src/engine/battle.js';
import { buildEnemies } from '../../src/engine/enemies.js';
import { activeUnit } from '../../src/engine/rules.js';
import { unitSetup } from '../../src/engine/setup.js';
import { creatureStats } from '../../src/engine/stats.js';
import { MOMENTUM } from '../../src/engine/vitals.js';
import type { BattleState, Grade, Unit, UnitSetup } from '../../src/engine/types.js';

const STURDY = { hp: 4000, atk: 60, def: 100 };
const make = (role: Role, spd: number, over: Partial<UnitSetup> = {}): UnitSetup => {
  const s = speciesNamed('Slagbuck');
  return { ...unitSetup(s, 10, { ...creatureStats(s, 10, 1, 'even'), ...STURDY, spd }), name: role, role, elements: ['ember'], ...over };
};
const battle = (mine: UnitSetup[], theirs: UnitSetup[], ai: Grade | null = null) => createBattle({ seed: 11, teams: [mine, theirs], ai: [null, ai] }).state;
const unit = (state: BattleState, id: string) => state.units.find((u) => u.id === id)!;
const act = (state: BattleState, action: BattleAction) => applyAction(state, activeUnit(state)!.side, action);
const item = (itemId: ItemId): BattleAction => ({ type: 'item', itemId });
const defend: BattleAction = { type: 'defend' };
const attack = (target: string): BattleAction => ({ type: 'attack', target });
const damageIn = (events: BattleEvent[]) => events.flatMap((e) => (e.t === 'damage' ? [e.amount] : []))[0] ?? 0;

describe('skill ranks', () => {
  it.each([
    ['a hit', KITS.cinderkid.knack, 'damage'], ['an element', ELEMENT_SKILLS.ember, 'damage'], ['a barrier', KITS.cairnlet.knack, 'barrier'],
    ['healing', KITS.thimbloom.knack, 'heal'], ['a stored hit', KITS.quarrat.knack, 'next'],
  ] as const)('make %s stronger', (_name, skill, what) => {
    const kit = (Object.keys(KITS) as (keyof typeof KITS)[]).find((id) => KITS[id].knack === skill) ?? 'cinderkid';
    const effectAt = (rank: number) => {
      const state = battle([make('Combat', 900, { kit, skillRanks: { [skill.id]: rank } })], [make('Combat', 1)]);
      unit(state, 'a0').hp = 1000;
      const { state: after, events } = act(state, { type: 'skill', skillId: skill.id, target: skill.target === 'enemy' ? 'b0' : 'a0' });
      const me = unit(after, 'a0');
      return { damage: damageIn(events), barrier: me.barrier, heal: me.hp, next: 1 + (me.next?.power ?? 0) }[what];
    };
    expect(effectAt(5)).toBeGreaterThan(effectAt(1) * 1.05);
  });
});

describe('taunt', () => {
  it('allows any taunting enemy but no other', () => {
    let state = battle([make('Combat', 1)], [make('Tanker', 900, { kit: 'cairnlet' }), make('Tanker', 800, { kit: 'briarmour' }), make('Combat', 700)]);
    state = act(state, { type: 'skill', skillId: 'stoneStare', target: 'b0' }).state;
    state = act(state, { type: 'skill', skillId: 'brambleDare', target: 'b1' }).state;
    state = act(state, defend).state;
    expect(() => act(state, attack('b0'))).not.toThrow();
    expect(() => act(state, attack('b1'))).not.toThrow();
    expect(() => act(state, attack('b2'))).toThrow(/taunting/);
  });
});

describe('enemy intentions', () => {
  const versusAi = () => battle([make('Combat', 900, { elements: ['tide'] })], [make('Combat', 1), make('Combat', 2)], 'elite');
  it('disappear when a hit breaks the enemy', () => {
    const state = versusAi();
    unit(state, 'b0').guard = 1;
    expect(unit(state, 'b0').intent).not.toBeNull();
    const { state: next, events } = act(state, attack('b0'));
    expect(events).toContainEqual({ t: 'skip', unit: 'b0', reason: 'broken' });
    expect(unit(next, 'b1').intent).not.toBeNull();
  });
  it('are not planned while Broken or asleep', () => {
    const state = versusAi();
    Object.assign(unit(state, 'b0'), { hp: 4000, status: { kind: 'sleep', turns: 9 } });
    const next = act(state, attack('b1')).state;
    expect(next.round).toBe(2);
    expect(unit(next, 'b0').intent).toBeNull();
  });
  it('plan one finisher per side', () => {
    const state = versusAi();
    state.momentum[1] = 100;
    Object.assign(unit(state, 'a0'), { hp: 100, maxHp: 100 });
    for (const foe of ['b0', 'b1']) unit(state, foe).status = { kind: 'sleep', turns: 1 };
    const next = act(state, defend).state;
    const finishers = next.units.filter((u) => u.intent?.action.type === 'finisher');
    expect(next.momentum[1]).toBe(100);
    expect(finishers).toHaveLength(1);
  });
});

describe('statuses', () => {
  it('hold sleep for its turns, then ward against another', () => {
    const state = battle([make('Combat', 900)], [make('Combat', 1)]);
    Object.assign(unit(state, 'b0'), { status: { kind: 'sleep', turns: 2 }, sleepWard: 4 });
    const first = act(state, defend);
    expect(first.events).toContainEqual({ t: 'skip', unit: 'b0', reason: 'sleep' });
    const second = act(first.state, defend);
    expect(second.events).toContainEqual({ t: 'cured', unit: 'b0', kind: 'sleep' });
    expect(unit(second.state, 'b0').status).toBeNull();
    expect(unit(second.state, 'b0').sleepWard).toBeGreaterThan(0);
  });
  it('wake a sleeper that is hit', () => {
    const state = battle([make('Combat', 900)], [make('Combat', 1)]);
    unit(state, 'b0').status = { kind: 'sleep', turns: 2 };
    expect(unit(act(state, attack('b0')).state, 'b0').status).toBeNull();
  });
  it('credit the other side when poison knocks out', () => {
    const state = battle([make('Combat', 900)], [make('Combat', 1), make('Combat', 2)]);
    Object.assign(unit(state, 'b1'), { hp: 1, anchored: false, status: { kind: 'poison', turns: 3 } });
    const { state: next, events } = act(state, defend);
    expect(events).toContainEqual({ t: 'faint', unit: 'b1' });
    expect(next.momentum[0]).toBe(MOMENTUM.defend + MOMENTUM.knockout);
    expect(next.momentum[1]).toBe(MOMENTUM.allyLost);
  });
});

describe('timed effects', () => {
  it('drop the barrier at the owner next turn', () => {
    let state = battle([make('Combat', 900)], [make('Combat', 1)]);
    state = act(state, defend).state;
    expect(unit(state, 'a0').barrier).toBeGreaterThan(0);
    state = act(state, defend).state;
    expect(unit(state, 'a0').barrier).toBe(0);
  });
  it('keep a shield from a teammate through the owner turn that follows', () => {
    let state = battle([make('Support', 900), make('Combat', 800)], [make('Combat', 1)]);
    state = act(act(state, item('ward')).state, defend).state;
    expect(activeUnit(state)!.id).toBe('a1');
    const shield = unit(state, 'a1').barrier;
    expect(shield).toBeGreaterThan(0);
    state = act(state, attack('b0')).state;
    const struck = act(state, attack('a1')).events.find((e) => e.t === 'damage');
    expect(struck).toMatchObject({ unit: 'a1' });
    expect(struck!.absorbed).toBeGreaterThan(0);
    state = act(act(state, defend).state, defend).state;
    expect(unit(state, 'a1').barrier).toBe(0);
  });
  it('return Reckless Brew stats after two rounds', () => {
    let state = battle([make('Tanker', 900)], [make('Combat', 1)]);
    const { atk, def } = unit(state, 'a0');
    state = act(state, item('brew')).state;
    expect(unit(state, 'a0').atk).toBeGreaterThan(atk);
    for (let i = 0; i < 4; i++) state = act(state, defend).state;
    expect(unit(state, 'a0')).toMatchObject({ atk, def, brew: null });
  });
  it('dodge about half of the hits behind a Fog Jar', () => {
    let missed = 0;
    for (let seed = 1; seed <= 400; seed++) {
      let { state } = createBattle({ seed: seed * 101, teams: [[make('Combat', 900)], [make('Combat', 1)]], ai: [null, null] });
      state = act(act(state, item('fog')).state, defend).state;
      if (act(state, attack('a0')).events.some((e) => e.t === 'miss')) missed++;
    }
    expect(missed / 400).toBeGreaterThan(0.4);
    expect(missed / 400).toBeLessThan(0.6);
  });
});

describe('team effects', () => {
  const team = () => battle([make('Support', 900), make('Tanker', 2)], [make('Combat', 1)]);
  const hurt = (state: BattleState) => { for (const id of ['a0', 'a1']) unit(state, id).hp = 1000; return state; };
  const each = (state: BattleState, check: (u: Unit) => void) => ['a0', 'a1'].forEach((id) => check(unit(state, id)));
  it('heal everyone with Saltbalm', () => each(act(hurt(team()), item('balm')).state, (u) => expect(u.hp).toBe(1000 + Math.round(u.maxHp * 0.15))));
  it('shield everyone with Coral Ward', () => each(act(team(), item('ward')).state, (u) => expect(u.barrier).toBeGreaterThan(0)));
  it('heal and cure everyone with Second Dawn', () => {
    const state = hurt(team());
    state.momentum[0] = 100;
    unit(state, 'a1').status = { kind: 'chill', turns: 3 };
    const next = act(state, { type: 'finisher', target: 'a0' }).state;
    each(next, (u) => expect(u.hp).toBe(1000 + Math.round(u.maxHp * 0.3)));
    expect(unit(next, 'a1').status).toBeNull();
  });
  it('chip two Guard and shield the team with Bulwark Slam', () => {
    const state = battle([make('Tanker', 900), make('Support', 2)], [make('Combat', 1)]);
    state.momentum[0] = 100;
    const next = act(state, { type: 'finisher', target: 'b0' }).state;
    expect(unit(next, 'b0').guard).toBe(1);
    each(next, (u) => expect(u.barrier).toBeGreaterThan(0));
  });
});

describe('normal enemies', () => {
  it('lean towards the strongest member of an uneven team', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const foes = buildEnemies({ rng: seed * 7919 }, 'normal', [{ level: 60, tier: 5 }, { level: 1, tier: 2 }, { level: 1, tier: 2 }]);
      for (const { level } of foes) expect(Math.abs(level - 40)).toBeLessThanOrEqual(1);
    }
  });
  it('follow stars and skill ranks', () => {
    const against = (star: number, rank: number) =>
      buildEnemies({ rng: 7919 }, 'normal', Array.from({ length: 3 }, () => ({ level: 60, tier: 5 as const, star, skillRanks: { first: rank, second: rank } })));
    const [fresh, trained] = [against(1, 1), against(5, 4)];
    for (const [i, { stats, skillRanks }] of trained.entries()) {
      expect(stats.atk / fresh[i]!.stats.atk).toBeCloseTo(1.16, 1);
      expect(Object.values(skillRanks).every((rank) => rank === 4)).toBe(true);
    }
  });
});

describe('high stakes enemies', () => {
  it('match the strongest member, so weak company does not soften them', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const foes = buildEnemies({ rng: seed * 7919 }, 'highStakes', [{ level: 90, tier: 7 }, { level: 1, tier: 1 }, { level: 1, tier: 1 }]);
      expect(Math.min(...foes.map((foe) => foe.level))).toBeGreaterThanOrEqual(90);
    }
  });
});

describe('round limit', () => {
  it.each([[0, 4000, 10], [1, 10, 4000]] as const)('gives side %i the win when healthier', (winner, mine, theirs) => {
    let state = battle([make('Combat', 900)], [make('Combat', 1)]);
    unit(state, 'a0').hp = mine;
    unit(state, 'b0').hp = theirs;
    while (state.winner === null) state = act(state, defend).state;
    expect([state.round, state.winner]).toEqual([ROUND_LIMIT, winner]);
  });
});
