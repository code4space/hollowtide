import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { BattleEvent, Wind } from '@hollowtide/contracts';
import { BELL, BOSS_RULES } from '../../src/content/bosses.js';
import { ISLANDS, type Island, type IslandNode } from '../../src/content/islands.js';
import { speciesNamed } from '../../src/content/species.js';
import { applyAction, createBattle, ROUND_LIMIT } from '../../src/engine/battle.js';
import { buildFight, poolFor } from '../../src/engine/enemies.js';
import { unitSetup } from '../../src/engine/setup.js';
import type { BattleState, UnitSetup } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';
import { rollOutcome, shifted } from '../../src/modules/adventure/service.js';
import { afterOutcome, arriveAt, gaugeOf, lockedBy, pathsFrom, type Progress } from '../../src/modules/adventure/travel.js';
import type { Travel } from '../../src/db/schema.js';
import { crewOf } from './first-crew.js';

const make = (spd: number, over: Partial<UnitSetup> = {}): UnitSetup => ({
  ...unitSetup(speciesNamed('Slagbuck'), 10, { hp: 1, atk: 1, def: 1, spd: 1 }), name: 'Test',
  stats: { hp: 4000, atk: 60, def: 100, spd }, skillRanks: {}, ...over,
});
const bossFight = (mine = [make(900)], theirs = [make(1), make(2)]) => createBattle({ seed: 11, teams: [mine, theirs], ai: [null, null], boss: 'tollingBell' });
const rule = BOSS_RULES.tollingBell;
const TOLL = 'The bell tolls. The sound hits your whole team!';
const playRound = (state: BattleState) => {
  const events: BattleEvent[] = [];
  let current = state;
  const { round } = state;
  while (current.winner === null && current.round === round) {
    const side = current.units.find((u) => u.id === current.order[current.turn])!.side;
    const next = applyAction(current, side, { type: 'defend' });
    current = next.state;
    events.push(...next.events);
  }
  return { state: current, events };
};
const tolled = (events: BattleEvent[]) => events.some((e) => e.t === 'boss' && e.text === TOLL);
const unit = (state: BattleState, id: string) => state.units.find((u) => u.id === id)!;

describe('the tolling bell', () => {
  it('counts down, then hits only the player team every third round', () => {
    let { state } = bossFight();
    const tolls: number[] = [];
    for (let i = 0; i < 6; i++) {
      const next = playRound(state);
      state = next.state;
      if (tolled(next.events)) {
        tolls.push(state.round);
        const struck = next.events.filter((e) => e.t === 'damage');
        expect(struck).toMatchObject([{ unit: 'a0', amount: Math.round(unit(state, 'a0').maxHp * BELL.damage) }]);
      }
    }
    expect(tolls).toEqual([3, 6]);
  });
  it('is softened by a barrier raised the round before', () => {
    let { state } = bossFight();
    state = playRound(state).state;
    const toll = playRound(state).events.find((e) => e.t === 'damage');
    expect(toll!.absorbed).toBeGreaterThan(0);
  });
  it('cracks once at half health: faster, but with less defence and Guard', () => {
    const { state } = bossFight();
    const { def } = unit(state, 'b0');
    Object.assign(unit(state, 'b0'), { hp: 2010, guard: 1 });
    const hurt = applyAction(state, 0, { type: 'attack', target: 'b0' });
    expect(hurt.state.boss).toMatchObject({ phase: 2 });
    expect(hurt.state.boss!.wait).toBeLessThanOrEqual(2);
    expect(unit(hurt.state, 'b0')).toMatchObject({ guard: 2, maxGuard: 2 });
    expect(unit(hurt.state, 'b0').def).toBeLessThan(def);
    const again = playRound(hurt.state).events.filter((e) => e.t === 'boss' && e.text === rule.phaseText);
    expect(again).toHaveLength(0);
  });
  it('stops when the Warden falls', () => {
    const { state } = bossFight();
    Object.assign(unit(state, 'b0'), { hp: 1, anchored: false });
    const quiet = applyAction(state, 0, { type: 'attack', target: 'b0' });
    expect(quiet.events).toContainEqual(expect.objectContaining({ t: 'boss', text: rule.endText }));
    let next = quiet.state;
    for (let i = 0; i < 4; i++) { const round = playRound(next); next = round.state; expect(tolled(round.events)).toBe(false); }
  });
  it.each([['standing', 1, 1], ['beaten', 0, 0]])('counts the round limit by whether the Warden is %s', (_, wardenHp, winner) => {
    const { state } = bossFight();
    state.round = ROUND_LIMIT;
    Object.assign(unit(state, 'b0'), { hp: wardenHp, fainted: !wardenHp });
    unit(state, 'b1').hp = 1;
    expect(playRound(state).state.winner).toBe(winner);
  });
  it('can end the battle by itself, with nobody left to plan against', () => {
    const { state } = createBattle({ seed: 11, teams: [[make(900)], [make(1)]], ai: [null, 'boss'], boss: 'tollingBell' });
    state.boss!.omen = { rounds: 1 };
    Object.assign(unit(state, 'a0'), { hp: 200, def: 100_000 });
    const { events, state: over } = applyAction(state, 0, { type: 'attack', target: 'b0' });
    expect(over.winner).toBe(1);
    expect(events.at(-1)).toEqual({ t: 'end', winner: 1 });
  });
});

describe('carried condition', () => {
  it('starts hurt', () => {
    const { opening, state } = createBattle({ seed: 3, teams: [[make(900, { health: 0.4 })], [make(1)]], ai: [null, null] });
    expect(unit(opening, 'a0')).toMatchObject({ hp: 1600, maxHp: 4000 });
    expect(opening.round).toBe(0);
    expect(state.round).toBe(1);
  });
});

describe('battle view', () => {
  it('sends only the fields in the contract', () => {
    const { state } = bossFight();
    const row = { id: 'x', mode: 'adventure' as const, version: 1, rewards: null, islandId: null, state, playerId: 'secret' };
    const view = battleView(state, 0, row);
    expect(Object.keys(view)).not.toContain('state');
    expect(Object.keys(view)).not.toContain('playerId');
    expect(view.boss).toMatchObject({ name: 'Tolling Bell', phase: 1, notice: 'The bell tolls in 2 rounds' });
  });
});

const wardenOf = (island: Island) => island.nodes.find(({ kind }) => kind === 'warden')!;
const HIDDEN = (island: Island) => island.nodes.filter(({ hidden }) => hidden).map(({ id }) => id);

interface Spot { nodeId: string | null; trip: Travel; cleared: string[] }
interface Walk { spots: Map<string, Spot>; next: Map<string, string[]> }
const keyOf = ({ nodeId, trip, cleared }: Spot) => [nodeId, trip.wind, trip.heat, [...cleared].sort()].join('|');
const campsOf = (island: Island) => island.nodes.filter(({ kind }) => kind === 'camp').map(({ id }) => id);

// Every state the travel rules allow
function walk(island: Island, progress: Partial<Progress> = {}, { from = [null, ...campsOf(island)] as (string | null)[], avoid = [] as string[], turns = true, burns = true } = {}): Walk {
  const seals = new Set(island.nodes.filter(({ kind }) => kind === 'seal').map(({ id }) => id));
  const queue: Spot[] = from.map((nodeId) => ({ nodeId, trip: {}, cleared: progress.cleared ?? [] }));
  const spots = new Map<string, Spot>();
  const next = new Map<string, string[]>();
  for (let spot = queue.pop(); spot; spot = queue.pop()) {
    const { nodeId, trip, cleared } = spot;
    if (spots.has(keyOf(spot))) continue;
    spots.set(keyOf(spot), spot);
    const known: Progress = { revealed: [], completed: false, ...progress, cleared };
    const steps = pathsFrom({ islandId: island.id, nodeId, resolved: true, travel: trip }, known).filter(({ node, barrier }) => !barrier && !avoid.includes(node.id) && (burns || !arriveAt(island, node, trip).burn));
    const reached = steps.flatMap(({ node }): Spot[] => {
      const there = arriveAt(island, node, trip).trip;
      const options = (turns || node.kind !== 'vane') && node.choices ? node.choices.flatMap(({ outcomes }) => outcomes) : [];
      const trips = options.length ? options.map((outcome) => afterOutcome(island, there, outcome)) : [there];
      return trips.map((after) => ({ nodeId: node.id, trip: after, cleared: seals.has(node.id) ? [...new Set([...cleared, node.id])] : cleared }));
    });
    next.set(keyOf(spot), reached.map(keyOf));
    queue.push(...reached);
  }
  return { spots, next };
}
const placesIn = ({ spots }: Walk) => new Set([...spots.values()].map(({ nodeId }) => nodeId));
function stuckSpots({ spots, next }: Walk, goal: string): string[] {
  const good = new Set([...spots].filter(([, { nodeId }]) => nodeId === goal).map(([key]) => key));
  for (let size = -1; size !== good.size;) {
    size = good.size;
    for (const [key, after] of next) if (after.some((step) => good.has(step))) good.add(key);
  }
  return [...spots.keys()].filter((key) => !good.has(key));
}

describe.each(ISLANDS)('$name', (island) => {
  const byId = new Map(island.nodes.map((node) => [node.id, node]));
  const choices = island.nodes.flatMap((node) => node.choices ?? []);
  const outcomes = choices.flatMap((choice) => choice.outcomes);
  const fights = island.nodes.flatMap(({ fight }) => fight ?? []);

  it('has 11 to 14 places, with ids the browser may send', () => {
    expect(byId.size).toBe(island.nodes.length);
    expect(island.nodes.length).toBeGreaterThanOrEqual(11);
    expect(island.nodes.length).toBeLessThanOrEqual(14);
    for (const id of [island.id, ...byId.keys(), ...choices.map((choice) => choice.id)]) expect(id).toMatch(/^[a-z]{1,20}$/);
  });
  it('links only places that exist', () => {
    const named = island.nodes.flatMap(({ exits, lights = [], bridges = {} }) => [...exits, ...lights, ...Object.keys(bridges)]);
    for (const id of [island.start, ...named, ...outcomes.flatMap(({ reveals = [] }) => reveals)]) expect(byId.has(id), id).toBe(true);
    for (const { exits, bridges = {} } of island.nodes) expect(exits).toEqual(expect.arrayContaining(Object.keys(bridges)));
  });
  it('reaches every place once the secrets are known', () => {
    const everything = walk(island, { revealed: HIDDEN(island), completed: true }, { from: [null] });
    expect(placesIn(everything)).toEqual(new Set([null, ...byId.keys()]));
  });
  it.each([['no secrets', false], ['every secret', true]])('never traps a traveller who knows %s', (_, known) => {
    const all = walk(island, known ? { revealed: HIDDEN(island), completed: true } : {});
    expect(stuckSpots(all, wardenOf(island).id)).toEqual([]);
  });
  it('ends only at the Warden', () => {
    expect(island.nodes.filter(({ exits }) => !exits.length).map(({ kind }) => kind)).toEqual(['warden']);
    for (const { exits } of island.nodes) if (exits.length) expect(exits.some((exit) => !byId.get(exit)!.hidden && !byId.get(exit)!.epilogue)).toBe(true);
  });
  it('offers more than one way through each half', () => {
    const middle = campsOf(island).at(0)!;
    const optional = (from: string | null, to: string) => island.nodes.filter(({ id, hidden, epilogue }) => {
      const without = walk(island, {}, { from: [from], avoid: [id] });
      return !hidden && !epilogue && id !== to && placesIn(walk(island, {}, { from: [from] })).has(id) && placesIn(without).has(to);
    });
    expect(optional(null, middle).length).toBeGreaterThanOrEqual(2);
    expect(optional(middle, wardenOf(island).id).length).toBeGreaterThanOrEqual(2);
  });
  it('lists odds that add up to 100', () => {
    for (const choice of choices) expect(choice.outcomes.reduce((sum, { chance }) => sum + chance, 0), choice.id).toBe(100);
  });
  it('says what every choice may cost', () => {
    for (const { hint, health = 0, heat = 0, wind } of outcomes) {
      expect(/\d+% HP/.exec(hint)?.[0], hint).toBe(health ? `${Math.round(Math.abs(health) * 100)}% HP` : undefined);
      expect(/heat [+-]\d/i.exec(hint)?.[0].slice(5), hint).toBe(heat ? `${heat > 0 ? '+' : ''}${heat}` : undefined);
      expect(/^(east|west) wind/i.exec(hint)?.[1]?.toLowerCase(), hint).toBe(wind);
    }
  });
  it('gives every hidden place a clue', () => {
    expect(outcomes.flatMap(({ reveals = [] }) => reveals)).toEqual(expect.arrayContaining(HIDDEN(island)));
    expect(island.nodes.flatMap(({ lights = [] }) => lights).filter((id) => byId.get(id)!.hidden)).toEqual([]);
  });
  it('has enough species for every fight, with no repeats', () => {
    for (const fight of fights) {
      const open = fight.foes.flatMap((foe) => ('species' in foe ? [] : [poolFor(foe)]));
      for (const pool of open) expect(pool.length).toBeGreaterThan(1);
      expect(new Set(open.flat()).size).toBeGreaterThanOrEqual(2 * open.length);
      for (let seed = 1; seed <= 50; seed++) {
        const foes = buildFight({ rng: seed * 7919 }, fight, crewOf(3));
        expect(new Set(foes.map((foe) => foe.speciesId)).size).toBe(fight.foes.length);
        expect(foes.every((foe) => foe.level === fight.level)).toBe(true);
      }
    }
  });
  it('climbs from its first level to its last, where the Warden waits with the right beast', () => {
    const [low, high] = island.levels;
    const warden = wardenOf(island).fight!;
    expect(byId.get(island.start)!.fight!.level).toBe(low);
    expect(warden.level).toBe(high);
    expect(warden.foes[0]).toEqual({ species: BEASTS[warden.boss!.rule] });
    for (const { level } of fights) expect(level >= low && level <= high).toBe(true);
  });
  it('meets Juno, and tells no line twice in one place', () => {
    expect(island.nodes.some(({ kind, fight, before }) => (kind === 'rival' || kind === 'seal') && fight && before.some(({ portrait }) => portrait === 'juno'))).toBe(true);
    for (const { before, after = [] } of island.nodes) {
      const lines = [...before, ...after].map(({ text }) => text);
      expect(before.length).toBeGreaterThan(0);
      expect(new Set(lines).size).toBe(lines.length);
    }
  });
  it('spreads its places over the map', () => {
    for (const [i, a] of island.nodes.entries()) {
      expect(a.x >= 0 && a.x <= 95 && a.y >= 0 && a.y <= 58, a.id).toBe(true);
      for (const b of island.nodes.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} and ${b.id}`).toBeGreaterThanOrEqual(11);
    }
    expect(crossings(island)).toBeLessThanOrEqual(1);
  });
});

const BEASTS = { tollingBell: 'Tollgrim', creepingSpores: 'Murkmother', forgeCycle: 'Slagmaw', turningWind: 'Vanegloria', heldTide: 'Thalassar' };
function crossings({ nodes }: Island): number {
  const at = (id: string) => nodes.find((node) => node.id === id)!;
  const trails = [...new Set(nodes.flatMap(({ id, exits }) => exits.map((exit) => [id, exit].sort().join(' '))))].map((trail) => trail.split(' '));
  const side = (p: IslandNode, q: IslandNode, r: IslandNode) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  const cross = ([a, b]: string[], [c, d]: string[]) => new Set([a, b, c, d]).size === 4
    && side(at(a!), at(b!), at(c!)) !== side(at(a!), at(b!), at(d!)) && side(at(c!), at(d!), at(a!)) !== side(at(c!), at(d!), at(b!));
  return trails.flatMap((trail, i) => trails.slice(i + 1).filter((other) => cross(trail, other))).length;
}

describe('the islands together', () => {
  const WORTH: Record<string, number> = { draw: 5, reed: 1, shell: 2, pearl: 5, moon: 25, dust: 0.3, shard: 1, notes: 1, log: 5, amber: 30 };
  const worth = (amounts: object = {}) => Object.entries(amounts).reduce((sum, [resource, amount]) => sum + WORTH[resource]! * amount, 0);
  it('grow richer by 10 to 15% each, besides what every Warden gives alike', () => {
    const ALIKE = { amber: 1, log: 1 };
    for (const { nodes } of ISLANDS) expect(nodes.find(({ kind }) => kind === 'warden')!.first).toMatchObject(ALIKE);
    const totals = ISLANDS.map(({ nodes }) => nodes.reduce((sum, { first }) => sum + worth(first), 0) - worth(ALIKE));
    for (const [i, total] of totals.slice(1).entries()) {
      expect(total / totals[i]!).toBeGreaterThan(1.09);
      expect(total / totals[i]!).toBeLessThan(1.16);
    }
  });
  it('pay little for a repeat', () => {
    for (const { nodes } of ISLANDS) for (const { id, first, repeat } of nodes) expect(worth(repeat), id).toBeLessThanOrEqual(worth(first) * 0.25);
  });
  it('never use a long dash', () => {
    const read = (folder: string) => readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.ts')).map((file) => readFileSync(path.join(folder, file), 'utf8'));
    for (const text of [...read('src/content/islands'), ...read('src/modules/adventure'), JSON.stringify(ISLANDS)]) expect(text).not.toContain('\u2014');
  });
  it('open one after another', () => {
    for (const [i, island] of ISLANDS.entries()) {
      expect(lockedBy(island, () => false)?.name).toBe(ISLANDS[i - 1]?.name);
      expect(lockedBy(island, (id) => id === ISLANDS[i - 1]?.id)).toBeNull();
    }
  });
});

const named = (id: string) => ISLANDS.find((island) => island.id === id)!;

describe('fog', () => {
  it('uses ids that say nothing about the place', () => {
    for (const { id, name, kind } of named('lanternmire').nodes) {
      expect(name.toLowerCase()).not.toContain(id);
      expect(kind).not.toBe(id);
    }
  });
});

describe('heat', () => {
  const kiln = named('kiln');
  const node = (id: string) => kiln.nodes.find((place) => place.id === id)!;
  it('rises with each place, never past the top, and burns at the top', () => {
    expect(arriveAt(kiln, node('row'), { heat: 1 })).toEqual({ trip: { heat: 4 }, burn: 0 });
    expect(arriveAt(kiln, node('garden'), { heat: 4 })).toEqual({ trip: { heat: 6 }, burn: 0.15 });
    expect(arriveAt(kiln, node('cistern'), { heat: 6 })).toEqual({ trip: { heat: 3 }, burn: 0 });
    expect(arriveAt(kiln, node('bank'), { heat: 6 })).toEqual({ trip: { heat: 0 }, burn: 0 });
  });
  it('leaves other islands cold', () => {
    expect(arriveAt(named('vane'), named('vane').nodes[0]!, {})).toEqual({ trip: {}, burn: 0 });
  });
  it.each([['the start', null, 'annealer'], ['the first camp', 'annealer', 'bank']])('has a cool road and a hot one from %s', (_, from, goal) => {
    expect(placesIn(walk(kiln, {}, { from: [from], burns: false })).has(goal)).toBe(true);
    expect([...walk(kiln, {}, { from: [from] }).spots.values()].some(({ trip }) => trip.heat === 6)).toBe(true);
  });
  it('is written on the way ahead', () => {
    const gauge = gaugeOf({ islandId: 'kiln', nodeId: 'row', resolved: true, travel: { heat: 4 } }, { cleared: [], revealed: [], completed: false })!;
    expect(gauge).toMatchObject({ label: 'Heat', value: 4, max: 6, danger: false });
    expect(gauge.text).toContain('The Glass Roses +3, and it costs the team 15% HP');
    expect(kiln.travel!.text).toContain('15% HP');
  });
});

describe('wind', () => {
  const vane = named('vane');
  it('has to be turned to reach the Warden from the first camp', () => {
    const goal = wardenOf(vane).id;
    expect(placesIn(walk(vane, {}, { from: ['perch'], turns: false })).has(goal)).toBe(false);
    expect(placesIn(walk(vane, {}, { from: ['perch'] })).has(goal)).toBe(true);
  });
  it('blocks a bridge with a reason, both ways round', () => {
    const at = (nodeId: string, wind: Wind) => pathsFrom({ islandId: 'vane', nodeId, resolved: true, travel: { wind } }, { cleared: [], revealed: [], completed: false });
    const open = (nodeId: string, wind: Wind) => at(nodeId, wind).filter(({ barrier }) => !barrier).map(({ node }) => node.id);
    expect(open('shelf', 'west')).toEqual(['perch', 'highvane']);
    expect(open('shelf', 'east')).toEqual(['highvane', 'letters']);
    expect(at('shelf', 'west').find(({ node }) => node.id === 'letters')!.barrier).toBe('The bridge to The Letter Room only holds in an east wind. The wind is west now.');
    expect(at('perch', 'east').find(({ node }) => node.id === 'shelf')!.barrier).toBe('The bridge to The Frost Shelf only holds in a west wind. The wind is east now.');
  });
});

describe('seals', () => {
  const sea = named('stillwater');
  const seals = sea.nodes.filter(({ kind }) => kind === 'seal').map(({ id }) => id);
  const goal = wardenOf(sea).id;
  const secret = { revealed: ['lamp'] };
  it('open the door with any three of the four', () => {
    expect(seals).toHaveLength(4);
    for (const seal of seals) expect(placesIn(walk(sea, secret, { from: ['tally'], avoid: [seal] })).has(goal), seal).toBe(true);
    for (const kept of seals) for (const other of seals) {
      const avoid = seals.filter((seal) => seal !== kept && seal !== other);
      if (kept !== other) expect(placesIn(walk(sea, secret, { from: ['tally'], avoid })).has(goal)).toBe(false);
    }
  });
  it('say how many are missing', () => {
    const barrier = (cleared: string[]) => pathsFrom({ islandId: 'stillwater', nodeId: 'tally', resolved: true, travel: {} }, { cleared, revealed: [], completed: false })
      .find(({ node }) => node.id === 'engine')!.barrier;
    expect(barrier(['bell'])).toBe('The door opens for three seals. You hold one, so you need two more.');
    expect(barrier(['bell', 'moon', 'glass'])).toBeNull();
  });
});

describe('event damage', () => {
  const member = (health: number) => ({ creatureId: 'c', health });
  it.each([[0.5, -0.15, 0.35], [0.1, -0.15, 0.05], [0.02, -0.15, 0.02], [0, 0.3, 0], [0.9, 0.3, 1]])('turns %d by %d into %d', (health, change, left) => {
    expect(shifted(member(health), change).health).toBeCloseTo(left);
  });
});

describe('fight size', () => {
  it('matches small teams in wild fights only', () => {
    const sizes = (id: string) => [1, 2, 3].map((team) => buildFight({ rng: 5 }, ISLANDS[0]!.nodes.find((node) => node.id === id)!.fight!, crewOf(team)).length);
    expect(sizes('tidepools')).toEqual([1, 2, 3]);
    expect(sizes('crossing')).toEqual([3, 3, 3]);
    expect(sizes('warden')).toEqual([3, 3, 3]);
  });

  it('goes easier on a small team, in wild fights only', () => {
    const leadHp = (id: string) => [1, 2, 3].map((team) => buildFight({ rng: 5 }, ISLANDS[0]!.nodes.find((node) => node.id === id)!.fight!, crewOf(team))[0]!.stats.hp);
    const [alone, pair, full] = leadHp('kelp') as [number, number, number];
    expect(alone).toBeLessThan(pair);
    expect(pair).toBeLessThan(full);
    expect(new Set(leadHp('warden')).size).toBe(1);
  });
});

describe('event finds', () => {
  it('always sit behind a fight, from every starting point', () => {
    for (const island of ISLANDS) {
      const byId = new Map(island.nodes.map((node) => [node.id, node]));
      const queue = [island.start, ...island.nodes.filter(({ kind }) => kind === 'camp').map(({ id }) => id)];
      const free = new Set<string>();
      for (let id = queue.pop(); id; id = queue.pop()) {
        const node = byId.get(id)!;
        if (free.has(id) || node.fight) continue;
        free.add(id);
        queue.push(...node.exits);
      }
      const paying = island.nodes.filter(({ choices }) => choices?.some(({ outcomes }) => outcomes.some(({ reward }) => reward)));
      expect(paying.length).toBeGreaterThan(0);
      expect(paying.filter(({ id }) => free.has(id))).toEqual([]);
    }
  });
});

describe('event odds', () => {
  it('follow the published chances', () => {
    const outcomes = ISLANDS[0]!.nodes.find((node) => node.id === 'wreck')!.choices![0]!.outcomes;
    const hits = Array.from({ length: 1000 }, (_, i) => rollOutcome(outcomes, i / 10)).filter((o) => o === outcomes[0]);
    expect(hits.length / 10).toBe(outcomes[0]!.chance);
  });
});
