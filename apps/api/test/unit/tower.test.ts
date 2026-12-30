import { describe, expect, it } from 'vitest';
import type { Element, Resource } from '@hollowtide/contracts';
import { BOSS_RULES } from '../../src/content/bosses.js';
import { WIN_REWARDS } from '../../src/content/economy.js';
import {
  BOONS, CHECKPOINT_EVERY, ECHOES, firstClear, getBoon, MILESTONES, mothOn, seasonClear, startKit, startPicks, type Boon,
} from '../../src/content/tower.js';
import { statusOf } from '../../src/content/crews.js';
import type { ExpeditionMember } from '../../src/db/schema.js';
import { createBattle } from '../../src/engine/battle.js';
import type { BattleState, UnitSetup } from '../../src/engine/types.js';
import { rested } from '../../src/modules/journey/team.js';
import { blessed, heldViews, hindered, offerViews, rollOffers, takeBoon, totalOf } from '../../src/modules/tower/boons.js';
import { floorFoes, floorPlan, GRADES, kindOf } from '../../src/modules/tower/floors.js';
import { afterFloor } from '../../src/modules/tower/team.js';
import { checkpointsOf } from '../../src/modules/tower/view.js';

const FLOORS = Array.from({ length: 200 }, (_, i) => i + 1);
const SEASONS = ['week:2026-12-21', 'week:2026-12-28', 'week:2027-01-04'];
const [season, otherSeason] = SEASONS as [string, string];
const planAll = (id: string) => FLOORS.map((floor) => floorPlan(id, floor));
const foesOn = (floor: number, id = season) => floorFoes(id, floorPlan(id, floor));

describe('floors', () => {
  it('are the same all week, and new the week after', () => {
    expect(FLOORS.map((floor) => foesOn(floor))).toEqual(FLOORS.map((floor) => foesOn(floor)));
    const changed = FLOORS.filter((floor) => JSON.stringify(foesOn(floor)) !== JSON.stringify(foesOn(floor, otherSeason)));
    expect(changed.length).toBeGreaterThan(190);
  });
  it('are elite every fifth and a boss every tenth', () => {
    expect([1, 4, 5, 6, 10, 15, 20, 99, 100].map(kindOf)).toEqual(['normal', 'normal', 'elite', 'normal', 'boss', 'elite', 'boss', 'normal', 'boss']);
  });
  it('never repeat a theme or a boss rule back to back, and use all of them', () => {
    for (const id of SEASONS) {
      const plans = planAll(id);
      const themes = plans.filter(({ rule }) => !rule).map(({ theme }) => theme);
      const rules = plans.flatMap(({ rule }) => (rule ? [rule] : []));
      for (const run of [themes, rules]) expect(run.filter((each, i) => each === run[i - 1])).toEqual([]);
      expect(new Set(rules.slice(0, 5)).size).toBe(Object.keys(BOSS_RULES).length);
    }
  });
  it('never get easier on the way up', () => {
    const levels = planAll(season).map(({ level }) => level);
    expect(levels[0]).toBe(5);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
  });
  it('all hold three different foes and open as battles', () => {
    for (const id of SEASONS) for (const plan of planAll(id)) {
      const foes = floorFoes(id, plan);
      expect(new Set(foes.map(({ speciesId }) => speciesId)).size).toBe(3);
      expect(foes.every(({ stats }) => Object.values(stats).every((value) => Number.isInteger(value) && value > 0))).toBe(true);
      expect(() => createBattle({ seed: 1, teams: [foes, foes], ai: [null, GRADES[plan.kind]], boss: plan.rule })).not.toThrow();
    }
  });
  it('are led by the echo of the beast that owns the rule', () => {
    for (const { floor, rule } of planAll(season)) if (rule) expect(foesOn(floor)[0]!.name).toBe(`${ECHOES[rule].beast} Echo`);
  });
  it('keep the promise of their theme', () => {
    const plansOf = (theme: string) => SEASONS.flatMap(planAll).filter((plan) => plan.theme?.id === theme).map(({ species }) => species);
    const roles = (theme: string) => new Set(plansOf(theme).map((species) => species.map(({ role }) => role[0]).sort().join('')));
    const shared = (lists: Element[][]) => lists[0]!.filter((element) => lists.every((list) => list.includes(element)));
    expect(roles('glass')).toEqual(new Set(['CCC']));
    expect(roles('wall')).toEqual(new Set(['STT']));
    expect(roles('crew')).toEqual(new Set(['CST']));
    for (const species of plansOf('kin')) expect(shared(species.map(({ elements }) => elements))).not.toEqual([]);
    for (const species of plansOf('sickroom')) expect(new Set(species.map(statusOf)).size).toBe(3);
  });
});

const setup = (id: string, over: Partial<UnitSetup> = {}): UnitSetup => ({ ...foesOn(1)[0]!, creatureId: id, stats: { hp: 1000, atk: 1000, def: 1000, spd: 1000 }, maxGuard: 3, ...over });
const hurt: ExpeditionMember[] = [{ creatureId: 'one', health: 0.3 }, { creatureId: 'two', health: 0 }];
const fresh = ['one', 'two', 'three'].map(rested);
const fought = { units: [] } as unknown as BattleState;

describe('boons', () => {
  it.each(BOONS)('$name changes something, every time it is taken', ({ id, limit = 6 }) => {
    const outcome = (copies: number) => {
      const boons = Array<string>(copies).fill(id);
      return JSON.stringify([
        blessed([setup('one'), setup('two')], boons, 'one', true), hindered([setup('b')], boons, 'elite'), afterFloor(hurt, fought, 'normal', boons), totalOf(boons, 'team').resolve,
        copies && getBoon(id).scope === 'now' ? takeBoon({ boons: [], team: hurt }, id).team : hurt,
      ]);
    };
    if (getBoon(id).scope === 'now') return expect(outcome(1)).not.toBe(outcome(0));
    for (let copies = 1; copies <= limit; copies++) expect(outcome(copies)).not.toBe(outcome(copies - 1));
  });
  it('do what they say', () => {
    const statsWith = (boons: string[], leader = 'one', down = false) => blessed([setup('one'), setup('two')], boons, leader, down).map(({ stats }) => stats);
    expect(statsWith(['whetstone'])[0]).toMatchObject({ atk: 1090, def: 1000 });
    expect(statsWith(['reckless'])[1]).toMatchObject({ atk: 1180, def: 880 });
    expect(statsWith(['coat']).map(({ atk }) => atk)).toEqual([1160, 1000]);
    expect(statsWith(['chair'])[0]!.atk).toBe(1000);
    expect(statsWith(['chair'], 'one', true)[0]!.atk).toBe(1200);
    expect(hindered([setup('b')], ['hairline', 'lowwater'], 'boss')[0]).toMatchObject({ maxGuard: 2, stats: { hp: 880 } });
    expect(hindered([setup('b')], ['hairline', 'lowwater'], 'normal')[0]).toEqual(setup('b'));
    expect(takeBoon({ boons: [], team: hurt }, 'blanket').team.map(({ health }) => health)).toEqual([0.7, 0]);
    expect(takeBoon({ boons: [], team: hurt }, 'salts').team.map(({ health }) => health)).toEqual([0.3, 0.5]);
    expect([[], ['pockets'], ['pockets', 'pockets']].map((boons) => totalOf(boons, 'team').resolve)).toEqual([0, 1, 2]);
  });
  it('add less with every copy, and say so', () => {
    const offered = (count: number) => offerViews(['whetstone'], Array<string>(count).fill('whetstone'))[0]!;
    expect([0, 1, 2, 3].map((count) => offered(count).description)).toEqual(['Attack +9%', 'Attack +7%', 'Attack +6%', 'Attack +5%']);
    expect(heldViews(['whetstone', 'salts', 'whetstone'])).toEqual([{ id: 'whetstone', name: 'Whetstone', count: 2, description: 'Attack +16%' }]);
  });
  it('have ids the server accepts and texts without gaps', () => {
    for (const { id } of BOONS) {
      expect(id).toMatch(/^[a-z]{1,20}$/);
      expect(offerViews([id], [])[0]!.description).not.toMatch(/undefined|NaN|\u2014/);
    }
  });
});

describe('offers', () => {
  const groupOf = (id: string): Boon['group'] => getBoon(id).group;
  const roll = (boons: string[], team = fresh) => Array.from({ length: 200 }, (_, seed) => rollOffers({ rng: seed }, { boons, team }));
  it('hold one boon of each kind', () => {
    for (const offers of roll([])) expect(offers.map(groupOf)).toEqual(['care', 'might', 'bargain']);
  });
  it('never repeat the boon just taken or pass its limit, however long the run', () => {
    const maxed = BOONS.flatMap(({ id, limit }) => Array<string>(limit ?? 3).fill(id));
    for (const last of ['lungs', 'whetstone', 'barnacle', 'breeze']) for (const offers of roll([...maxed, last])) {
      expect(new Set(offers).size).toBe(3);
      expect(offers).not.toContain(last);
      expect(offers.every((id) => getBoon(id).limit === undefined)).toBe(true);
    }
  });
  it('leave out what would do nothing', () => {
    const seen = (team: ExpeditionMember[]) => new Set(roll([], team).flat());
    for (const id of ['blanket', 'salts']) {
      expect(seen(fresh)).not.toContain(id);
      expect(seen(hurt)).toContain(id);
    }
    expect(seen([rested('one')])).not.toContain('chair');
  });
});

describe('after a floor', () => {
  it('standing members rest a little, fainted ones stay down, and a boss floor restores all', () => {
    expect(afterFloor(hurt, fought, 'normal', []).map(({ health }) => health)).toEqual([0.42, 0]);
    expect(afterFloor(hurt, fought, 'elite', ['stove']).map(({ health }) => health)).toEqual([0.48, 0]);
    expect(afterFloor(hurt, fought, 'boss', [])).toEqual([rested('one'), rested('two')]);
  });
});

describe('checkpoints', () => {
  it('open after every elite and boss floor', () => {
    expect([0, 4, 5, 9, 10, 23].map(checkpointsOf)).toEqual([[1], [1], [1, 6], [1, 6], [1, 6, 11], [1, 6, 11, 16, 21]]);
  });
  it('give fewer boons than the climb they skip', () => {
    expect([startPicks(1), startKit(1)]).toEqual([0, []]);
    for (const floor of FLOORS.filter((each) => each > 1 && each % CHECKPOINT_EVERY === 1)) {
      const given = startPicks(floor) + startKit(floor).length;
      expect(startPicks(floor)).toBeGreaterThan(0);
      expect(given).toBeLessThan(floor - 1);
    }
  });
});

describe('rewards', () => {
  const total = (last: number, pay: (floor: number) => Partial<Record<Resource, number>>) => {
    const sum: Partial<Record<Resource, number>> = {};
    for (const floor of FLOORS.slice(0, last)) for (const [key, value] of Object.entries(pay(floor)) as [Resource, number][]) sum[key] = (sum[key] ?? 0) + value;
    return sum;
  };
  it('make a mid-level climb worth 10 to 15 arena wins a week', () => {
    const PRICE: Partial<Record<Resource, number>> = { draw: 5, reed: 1, shell: 2, pearl: 5, dust: 0.4, shard: 1 };
    const worth = (amounts: Partial<Record<Resource, number>>) => (Object.entries(amounts) as [Resource, number][]).reduce((sum, [resource, amount]) => sum + PRICE[resource]! * amount, 0);
    const wins = worth(total(37, (floor) => seasonClear(kindOf(floor)))) / worth(WIN_REWARDS.normal);
    expect(wins).toBeGreaterThanOrEqual(10);
    expect(wins).toBeLessThanOrEqual(15);
  });
  it('keep Moon Charms for milestones', () => {
    expect(total(200, (floor) => ({ ...firstClear(floor, kindOf(floor)) })).moon).toBeUndefined();
    expect(total(200, (floor) => seasonClear(kindOf(floor))).moon).toBeUndefined();
    expect(MILESTONES.every(({ reward }) => reward.moon)).toBe(true);
  });
  it('come with words of Moth that hold no em dash', () => {
    const lines = [...MILESTONES.map(({ story }) => story), ...(Object.keys(BOSS_RULES) as (keyof typeof BOSS_RULES)[]).flatMap((rule) => [mothOn(rule, 10), mothOn(rule, 20)])];
    for (const { portrait, text } of lines) {
      expect(portrait).toBe('moth');
      expect(text).toMatch(/^[^\u2014]{10,120}$/);
    }
  });
});
