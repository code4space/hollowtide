import { describe, expect, it } from 'vitest';
import type { BattleAction, BattleEvent, BattleView, CommandId } from '@hollowtide/contracts';
import { COMMANDS } from '../../src/content/captain.js';
import { DUEL_ROUNDS, duelSetup } from '../../src/content/duels.js';
import { ROSTER, type KitId } from '../../src/content/roster.js';
import { PASSIVES, skillsFor, ultimateOf } from '../../src/content/skills.js';
import { getSpecies, SPECIES, type Species } from '../../src/content/species.js';
import { TRAITS } from '../../src/content/traits.js';
import { chooseCommand, chooseIntent } from '../../src/engine/ai.js';
import { applyAction, createBattle } from '../../src/engine/battle.js';
import { activeUnit } from '../../src/engine/rules.js';
import type { BattleState, Grade, Side } from '../../src/engine/types.js';
import { battleView, eventsFor } from '../../src/engine/view.js';
import { act, attack, average, battle, cast, defend, dummy, fighter, hitsOn, lastOf, unit, unleash, until } from './combat-kit.js';

const card = { id: 'x', mode: 'duel' as const, version: 0, rewards: null, islandId: null };
const see = (state: BattleState, viewer: Side = 0): BattleView => battleView(state, viewer, card);
const lines = [...new Set(SPECIES.map(({ kit }) => kit))];
const MATCHES = Math.ceil(lines.length / 3);
const crew = (nth: number): Species[] => [0, 1, 2].map((i) => lastOf(lines[(nth * 3 + i) % lines.length] as KitId));
const CAPTAINS: [CommandId[], CommandId[]] = [['press', 'brace', 'mend', 'gap'], ['toll', 'notYet', 'allHands', 'turnTide']];
const duel = (nth: number, seed: number) =>
  createBattle({ seed, teams: [crew(nth).map(duelSetup), crew(nth + 5).map(duelSetup)], ai: [null, null], roundLimit: DUEL_ROUNDS, commands: CAPTAINS });
function nextMove(state: BattleState, grade: Grade): BattleAction {
  const user = activeUnit(state)!;
  const word = chooseCommand(state, user);
  return word ? { type: 'command', commandId: word.id, target: word.target } : chooseIntent(state, user, grade, 0).action;
}

function leaves(value: unknown, path = ''): [path: string, value: unknown][] {
  if (value === null || typeof value !== 'object') return [[path, value]];
  return Object.entries(value).flatMap(([key, inner]) => leaves(inner, Array.isArray(value) ? `${path}[]` : `${path}.${key}`));
}
// Everything about a person's unit that the other person may read
const PUBLIC = new Set([
  'id', 'side', 'boss', 'part', 'name', 'level', 'elements[]', 'nature', 'rank', 'look', 'look.skin', 'look.accessory', 'look.voice', 'role', 'tier', 'sprite', 'hp', 'maxHp', 'barrier', 'guard', 'maxGuard', 'broken', 'stats.atk', 'stats.def', 'stats.spd',
  'weakTo[]', 'resists[]', 'status', 'status.kind', 'status.turns', 'conditions[].id', 'conditions[].name', 'conditions[].good', 'conditions[].turns', 'conditions[].description', 'conditions[].stock',
  'effects.taunting', 'effects.anchored', 'effects.extraTurn', 'effects.hidden', 'effects.coveredBy', 'effects.nextHit', 'effects.chain',
  'trait', 'trait.name', 'trait.description', 'passive.name', 'passive.description', 'intent', 'ultimate',
  ...['id', 'name', 'description', 'target', 'element', 'slot', 'signature', 'cooldown', 'cooldownLeft', 'anyone', 'facts[].icon', 'facts[].text'].map((key) => `skills[].${key}`),
]);

interface Known { traits: Set<string>; skills: Set<string>; covers: Set<string> }
function checkSecrets(state: BattleState, viewer: Side, known: Known) {
  const view = see(state, viewer);
  const mine = activeUnit(state)?.side === viewer && state.winner === null;
  expect(view.forecast.length > 0).toBe(mine);
  // The Resolve of a rival is public, the commands are not
  expect(view.rivalResolve).toBe(state.captains![viewer === 0 ? 1 : 0]!.resolve);
  expect(view.captain!.commands.map(({ id }) => id)).toEqual(CAPTAINS[viewer]);
  for (const id of CAPTAINS[viewer === 0 ? 1 : 0]) expect(JSON.stringify(view)).not.toContain(COMMANDS[id].description);
  for (const theirs of view.units.filter(({ side }) => side === 1)) {
    const truth = unit(state, theirs.id);
    const species = getSpecies(truth.speciesId);
    const paths = leaves(theirs).map(([path]) => path.replace(/^\./, ''));
    for (const path of paths) expect(PUBLIC).toContain(path);
    expect(theirs).toMatchObject({ side: 1, ultimate: null, intent: null, passive: PASSIVES[truth.role] });
    expect(theirs.effects.nextHit).toBeNull();
    expect(theirs.trait?.name ?? null).toBe(known.traits.has(theirs.id) ? TRAITS[truth.kit].name : null);
    expect(theirs.skills.map(({ id }) => id).sort()).toEqual([...known.skills].filter((key) => key.startsWith(theirs.id)).map((key) => key.split('/')[1]).sort());
    expect(theirs.stats).toEqual({ atk: truth.atk, def: truth.def, spd: truth.spd });
    if (theirs.effects.coveredBy) expect(known.covers).toContain(theirs.id);
    // No sentence may name what was not shown
    const texts = JSON.stringify(theirs);
    if (!known.traits.has(theirs.id)) expect(texts).not.toContain(TRAITS[truth.kit].description);
    for (const skill of skillsFor(species)) if (!known.skills.has(`${theirs.id}/${skill.id}`)) expect(texts).not.toContain(skill.description);
    expect(texts).not.toContain(ultimateOf(truth).description);
  }
}
function learn(known: Known, events: BattleEvent[], state: BattleState) {
  for (const event of events) {
    if (event.t === 'trait') known.traits.add(event.unit);
    if (event.t === 'effect' && event.name === 'cover') known.covers.add(event.unit);
    if (event.t !== 'move') continue;
    const skill = skillsFor(getSpecies(unit(state, event.unit).speciesId)).find(({ name }) => name === event.name);
    if (skill) known.skills.add(`${event.unit}/${skill.id}`);
  }
}

describe('the view of a duel', () => {
  it('is checked for every kit there is', () => {
    expect(new Set(Array.from({ length: MATCHES }, (_, nth) => crew(nth).map(({ kit }) => kit)).flat())).toEqual(new Set(lines));
  });
  it.each(Array.from({ length: MATCHES }, (_, nth) => nth))('shows nothing the other player has not shown, match %i', (nth) => {
    let { state, events } = duel(nth, nth * 71 + 3);
    const known: Known = { traits: new Set(), skills: new Set(), covers: new Set() };
    learn(known, events, state);
    while (state.winner === null) {
      for (const viewer of [0, 1] as Side[]) checkSecrets(state, viewer, known);
      ({ state, events } = applyAction(state, activeUnit(state)!.side, nextMove(state, 'trainer')));
      learn(known, events, state);
    }
  });
  it('gives the acting player no number that betrays a hidden trait', () => {
    const start = (foe: string) => {
      const state = createBattle({ seed: 5, teams: [[fighter('Slagbuck', { spd: 900 })], [fighter(foe, { elements: ['gale'], role: 'Combat', name: 'Same', tier: 4 })]], ai: [null, null] }).state;
      unit(state, 'b0').hp = 1000;
      return state;
    };
    const numbers = (state: BattleState) => see(state).forecast.map(({ action, damage }) => [action, damage]);
    const secret = start('Brinehelm');
    expect(numbers(secret)).toEqual(numbers(start('Halcyora')));
    unit(secret, 'b0').traitShown = true;
    expect(numbers(secret)).not.toEqual(numbers(start('Halcyora')));
    // Against the AI nothing is hidden
    expect(see({ ...start('Brinehelm'), ai: [null, 'elite'] }).units[1]).toMatchObject({ trait: { name: TRAITS.brinepup.name } });
  });
  it('turns every side around for the second player', () => {
    const { state } = duel(1, 9);
    state.momentum = [30, 70];
    const view = see(state, 1);
    expect(view.momentum).toEqual([70, 30]);
    expect(view.units.map(({ id, side }) => [id, side])).toEqual(state.units.map(({ id, side }) => [id, 1 - side]));
    const events: BattleEvent[] = [{ t: 'momentum', side: 0, value: 5 }, { t: 'end', winner: 1 }, { t: 'order', unit: 'a0', change: 'hurried', order: ['a0'] }, { t: 'pressure', percent: 12 },
      { t: 'resolve', side: 1, value: 3 }, { t: 'command', side: 0, id: 'press', name: 'Press the Attack', unit: 'a0', target: null },
      { t: 'summon', how: 'comes', summon: { id: 'b0:shade', kind: 'shade', name: 'Old Pack', description: '', side: 1, owner: 'b0', rounds: 3 } }];
    expect(eventsFor(events, 0)).toEqual(events);
    expect(eventsFor(events, 1)).toEqual([
      { t: 'momentum', side: 1, value: 5 }, { t: 'end', winner: 0 }, events[2], events[3], { t: 'resolve', side: 0, value: 3 }, { ...events[5], side: 1 }, { t: 'summon', how: 'comes', summon: expect.objectContaining({ id: 'b0:shade', side: 0 }) },
    ]);
  });
  it('has no other event with a side in it', () => {
    const sided = new Set<string>();
    for (let nth = 0; nth < MATCHES; nth++) {
      let { state, events } = duel(nth, nth * 13 + 1);
      for (;;) {
        for (const event of events) if ('side' in event || 'winner' in event || ('summon' in event && 'side' in event.summon)) sided.add(event.t);
        if (state.winner !== null) break;
        ({ state, events } = applyAction(state, activeUnit(state)!.side, nextMove(state, 'elite')));
      }
    }
    expect([...sided].sort()).toEqual(['command', 'end', 'momentum', 'resolve', 'summon']);
  });
});

describe('the forecast', () => {
  it('is the average of what really happens', () => {
    for (const [name, id] of [['Slagbuck', 'attack'], ['Slagbuck', 'stoke'], ['Prismantis', 'rainbowJab'], ['Wreckluse', 'shipbreaker']] as const) {
      const state = battle([fighter(name, { spd: 900 })], [dummy(1, { stats: { hp: 40000, atk: 60, def: 100, spd: 1 } })]);
      const entry = see(state).forecast.find(({ action }) => action === id)!;
      const real = Array.from({ length: 300 }, (_, i) => hitsOn(act({ ...state, rng: i * 7919 }, id === 'attack' ? attack() : cast(id)).events, 'b0').reduce((sum, { amount }) => sum + amount, 0));
      expect(Math.abs(average(real) / entry.damage - 1)).toBeLessThan(0.05);
    }
  });
  it.each(['Stoatiletto', 'Borealynx', 'Kitelet'])('counts what the ultimate of %s does before it hits', (name) => {
    const state = battle([fighter(name, { spd: 900 })], [dummy(1, { stats: { hp: 40000, atk: 60, def: 100, spd: 1 } })]);
    state.momentum[0] = 100;
    const entry = see(state).forecast.find(({ action }) => action === 'ultimate')!;
    const real = Array.from({ length: 200 }, (_, i) => hitsOn(act({ ...state, rng: i * 7919 }, unleash()).events, 'b0').reduce((sum, { amount }) => sum + amount, 0));
    expect(Math.abs(average(real) / entry.damage - 1)).toBeLessThan(0.2);
  });
  it('names weakness, reaction, a break and a knockout', () => {
    const state = battle([dummy(900, { elements: ['spark'] })], [dummy(2), dummy(1)]);
    Object.assign(unit(state, 'b0'), { hp: 5, guard: 1 });
    const [weak, other] = see(state).forecast;
    expect(weak).toMatchObject({ action: 'attack', target: 'b0', effect: 'weak', breaks: true, fells: true, reaction: null });
    expect(other).toMatchObject({ target: 'b1', breaks: false, fells: false });
    const wet = battle([dummy(900, { elements: ['tide'] })], [dummy(1)]);
    unit(wet, 'b0').status = { kind: 'shock', turns: 2 };
    expect(see(wet).forecast[0]!.reaction).toEqual({ id: 'conduct', name: 'Conduct' });
  });
  it('lists the ultimate when it is ready, and only targets that may be picked', () => {
    const forecastOf = (user: ReturnType<typeof dummy>) => {
      const state = battle([user], [fighter('Cairnlet', { spd: 900 }), dummy(800)]);
      const walled = act(act(state, cast('stoneStare', 'b0')).state, defend).state;
      walled.momentum[0] = 100;
      return see(walled).forecast;
    };
    const aimedAt = (id: string, entries: BattleView['forecast']) => [...new Set(entries.filter(({ target }) => target === id).map(({ action }) => action))].sort();
    // Only area hits reach past the wall
    expect(aimedAt('b1', forecastOf(dummy(1)))).toEqual(['openFlue', 'ultimate']);
    const single = forecastOf(fighter('Slagbuck', { spd: 1 }));
    expect(aimedAt('b0', single)).toContain('ultimate');
    expect(aimedAt('b1', single)).toEqual([]);
  });
  it('is empty on the turn of somebody else, and after the end', () => {
    const state = battle([dummy(1)], [dummy(900)]);
    expect(see(state).forecast).toEqual([]);
    expect(see({ ...until(state, 'a0').state, winner: 0 }).forecast).toEqual([]);
  });
});

describe('what a unit wears', () => {
  it('shows its own stored hit, hiding, cover and weather', () => {
    let state = act(battle([fighter('Quarrat', { spd: 900 }), fighter('Brinepup', { spd: 800 }), dummy(700)], [dummy(1)], { weather: 'longDusk' }), cast('digIn', 'a0')).state;
    state = act(state, cast('shieldOath', 'a2')).state;
    const { units, weather, pressure } = see(state);
    expect(units[0]!.effects).toMatchObject({ hidden: true, nextHit: 'Next hit: +90% damage, chips 1 more Guard' });
    expect(units[2]!.effects.coveredBy).toBe('a1');
    expect(weather).toMatchObject({ id: 'longDusk', roundsLeft: 4 });
    expect(pressure).toBe(0);
    expect(see({ ...state, round: 9 }).pressure).toBe(24);
  });
  it('knows a picture and a kit for every creature', () => {
    for (const species of ROSTER) expect(see(battle([fighter(species)], [dummy()])).units[0]).toMatchObject({ name: species.name, passive: PASSIVES[species.role] });
  });
});
