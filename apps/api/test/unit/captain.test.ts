import { describe, expect, it } from 'vitest';
import type { BattleEvent, CommandId } from '@hollowtide/contracts';
import { COMMAND_IDS, COMMANDS, FIRST_COMMANDS, RESOLVE, RIVAL_COMMANDS } from '../../src/content/captain.js';
import type { SkillEffect } from '../../src/content/effects.js';
import { ISLANDS } from '../../src/content/islands.js';
import { speciesNamed } from '../../src/content/species.js';
import { chooseCommand } from '../../src/engine/ai.js';
import { applyAction } from '../../src/engine/battle.js';
import { blockedBy, captainView } from '../../src/engine/captain.js';
import { activeUnit } from '../../src/engine/rules.js';
import { IllegalAction, type BattleState, type UnitSetup } from '../../src/engine/types.js';
import { FIRST_SWELL, MOMENTUM } from '../../src/engine/vitals.js';
import { checkSound, checkWords } from './ability-kit.js';
import { act, attack, average, battle, begin, cast, condition, conditions, defend, dummy, fighter, hitsOn, only, passRound, say, slotOf, unit, until } from './combat-kit.js';

const FULL = { resolve: RESOLVE.most };
const trio = (): UnitSetup[] => [dummy(900), dummy(800), dummy(700)];
const field = (commands: CommandId[] = COMMAND_IDS, ahead = FULL) => battle(trio(), [dummy(3), dummy(2), dummy(1)], { commands: [commands, null], ahead });
const captain = (state: BattleState, side: 0 | 1 = 0) => state.captains![side]!;
const fell = (state: BattleState, id: string) => { Object.assign(unit(state, id), { hp: 0, fainted: true, conditions: [], status: null, barrier: 0 }); state.order = state.order.filter((each) => each !== id); return state; };
const effectIn = <K extends SkillEffect['kind']>(id: CommandId, kind: K) => COMMANDS[id].effects.find((effect): effect is Extract<SkillEffect, { kind: K }> => effect.kind === kind)!;
const aimFor = (id: CommandId) => ({ enemy: 'b0', ally: 'a1', fallen: 'a2', team: undefined, self: undefined })[COMMANDS[id].target];
const given = (id: CommandId, state = field()) => act(id === 'notYet' ? fell(state, 'a2') : state, say(id, aimFor(id)));

describe('every command', () => {
  it('is known, costs what it can, and is described in one plain sentence', () => {
    expect(COMMAND_IDS).toHaveLength(9);
    expect(FIRST_COMMANDS).toEqual(['press', 'brace', 'mend', 'gap']);
    expect(new Set(COMMAND_IDS.map((id) => COMMANDS[id].name)).size).toBe(9);
    for (const id of COMMAND_IDS) {
      const { name, description, cost, rest, once, effects } = COMMANDS[id];
      expect(cost).toBeGreaterThan(0);
      expect(cost).toBeLessThanOrEqual(RESOLVE.most);
      expect(rest > 0 || once).toBe(true);
      expect(description.length).toBeLessThan(115);
      expect(name + description).not.toMatch(/\u2014|\.$/);
      expect(effects.length).toBeGreaterThan(0);
    }
  });
  it('is taught by one Warden each, after the first four', () => {
    const taught = COMMAND_IDS.filter((id) => !FIRST_COMMANDS.includes(id)).map((id) => COMMANDS[id].taughtBy);
    expect([...taught].sort()).toEqual(ISLANDS.map(({ id }) => id).sort());
  });
  it.each(COMMAND_IDS)('%s says the numbers of its rule', (id) => {
    // Pressed and Braced have the strength of their condition
    checkWords(COMMANDS[id].description, COMMANDS[id].effects);
    for (const effect of COMMANDS[id].effects) if (effect.kind === 'chip') expect(COMMANDS[id].description).toContain(`${effect.guard} Guard`);
    expect(COMMANDS[id].description.includes('Once per battle')).toBe(Boolean(COMMANDS[id].once));
  });
  it.each(COMMAND_IDS)('%s costs its Resolve and does not end the turn', (id) => {
    const { state, events } = given(id);
    const { name, cost, target } = COMMANDS[id];
    expect(captain(state).resolve).toBe(RESOLVE.most - cost);
    expect(events[0]).toEqual({ t: 'command', side: 0, id, name, unit: 'a0', target: target === 'team' || target === 'self' ? null : aimFor(id) });
    expect(events[1]).toEqual({ t: 'resolve', side: 0, value: RESOLVE.most - cost });
    expect(events.length).toBeGreaterThan(2);
    expect(activeUnit(state)!.id).toBe('a0');
    expect(state.turn).toBe(0);
    checkSound(state, events);
    expect(activeUnit(act(state, attack()).state)!.id).not.toBe('a0');
  });
  it.each(COMMAND_IDS)('%s rests for the rounds it names', (id) => {
    let { state } = given(id);
    const { rest, once } = COMMANDS[id];
    const seen: (string | null)[] = [];
    for (let round = 1; round <= rest; round++) {
      state = passRound(state).state;
      captain(state).resolve = RESOLVE.most;
      if (id === 'notYet') fell(state, 'a1');
      seen.push(blockedBy(state, 0, id));
    }
    if (once) return expect(seen).toEqual([]);
    expect(seen).toEqual([...Array.from({ length: rest - 1 }, (_, i) => `Ready again in ${rest - 1 - i} ${rest - 1 - i === 1 ? 'round' : 'rounds'}`), null]);
    expect(() => act(state, say(id, aimFor(id)))).not.toThrow();
  });
  it.each(COMMAND_IDS)('%s cannot be given twice, or beside another one, in a round', (id) => {
    const { state } = given(id);
    captain(state).resolve = RESOLVE.most;
    const other = id === 'press' ? 'brace' : 'press';
    expect(() => act(state, say(id, aimFor(id)))).toThrow(COMMANDS[id].once ? 'Only once per battle' : 'One command each round');
    expect(() => act(state, say(other))).toThrow('One command each round');
    // Not on the turn of a teammate either
    const next = act(state, defend).state;
    expect(activeUnit(next)!.side).toBe(0);
    expect(() => act(next, say(other))).toThrow('One command each round');
    expect(() => act(passRound(next).state, say(other))).not.toThrow();
  });
});

describe('what they do', () => {
  const dealt = (state: BattleState, move = attack(), to = 'b0') => average(Array.from({ length: 80 }, (_, seed) => hitsOn(act({ ...structuredClone(state), rng: seed * 7919 + 1 }, move).events, to)[0]!.amount));
  it('Press the Attack makes the whole team hit harder, for one turn each', () => {
    const plain = field(), pressed = given('press').state;
    expect(pressed.units.filter(({ side }) => side === 0).map(conditions)).toEqual([['pressed'], ['pressed'], ['pressed']]);
    expect(dealt(pressed) / dealt(plain)).toBeCloseTo(1.25, 1);
    let state = pressed;
    for (const id of ['a0', 'a1', 'a2']) {
      expect(activeUnit(state)!.id).toBe(id);
      expect(conditions(unit(state, id))).toEqual(['pressed']);
      state = act(state, attack()).state;
    }
    expect(conditions(unit(until(state, 'a0').state, 'a0'))).toEqual([]);
    expect(until(state, 'a0').state.units.flatMap(conditions)).toEqual([]);
  });
  it('Press also counts for whoever acted before it was given', () => {
    const late = act(act(field(), defend).state, say('press')).state;
    const next = until(late, 'a0').state;
    expect(next.round).toBe(2);
    expect(conditions(unit(next, 'a0'))).toEqual(['pressed']);
    expect(until(act(next, defend).state, 'a1').state.units.flatMap(conditions)).toEqual([]);
  });
  it('Hold the Line softens every hit until the hearer acts again', () => {
    const braced = given('brace').state;
    const toFoe = (state: BattleState) => until(state, 'b0').state;
    for (const state of [braced, field()]) for (const each of state.units) each.barrier = 0;
    const taken = (state: BattleState) => { const at = toFoe(state); for (const each of at.units) each.barrier = 0; return dealt(at, attack('a2'), 'a2'); };
    expect(taken(braced) / taken(field())).toBeCloseTo(0.65, 1);
    expect(until(act(braced, defend).state, 'a0').state.units.flatMap(conditions)).toEqual([]);
  });
  it('Catch Your Breath heals and cures one teammate, or the hearer', () => {
    const state = field();
    for (const id of ['a0', 'a1']) Object.assign(unit(state, id), { hp: 1000, status: { kind: 'poison', turns: 3 }, conditions: [condition('defDown', 0.3, 3, 'b0')] });
    for (const [id, other] of [['a1', 'a0'], ['a0', 'a1']] as const) {
      const { state: after, events } = act(state, say('mend', id));
      expect(unit(after, id)).toMatchObject({ hp: 2000, status: null, conditions: [] });
      expect(unit(after, other)).toMatchObject({ hp: 1000, status: { kind: 'poison' } });
      expect(events[0]).toMatchObject({ target: id });
    }
  });
  it('Find the Gap makes the next hit find a weakness, whatever its element', () => {
    const { state } = given('gap');
    const [hit] = hitsOn(act(state, attack()).events, 'b0');
    expect(hit!.effect).toBe('weak');
    const after = act(state, attack()).state;
    expect(unit(after, 'b0').guard).toBe(unit(state, 'b0').guard - 1);
    expect(after.momentum[0]).toBe(FIRST_SWELL + MOMENTUM.attack + MOMENTUM.weakHit);
    expect(unit(after, 'a0').next).toBeNull();
    // Waits if the hearer does something else first
    expect(unit(act(state, defend).state, 'a0').next).toMatchObject({ seeks: true });
  });
  it('Find the Gap is for one hit, not for each of many', () => {
    const state = battle([fighter('Buccanotter', { spd: 900, elements: ['gale'] })], [dummy(2), dummy(1)], { commands: [['gap'], null] });
    const { events } = act(act(state, say('gap')).state, cast(slotOf(speciesNamed('Buccanotter'), 2).id));
    const hits = hitsOn(events, 'b0');
    expect(hits.length).toBeGreaterThan(1);
    expect(hits.filter(({ effect }) => effect === 'weak')).toHaveLength(1);
  });
  it('Sound the Bell takes 1 Guard and sends a foe to the end of the round', () => {
    const { state, events } = given('toll');
    expect(state.order.filter((id) => id.startsWith('b'))).toEqual(['b1', 'b2', 'b0']);
    expect(unit(state, 'b0').guard).toBe(unit(field(), 'b0').guard - 1);
    expect(only(events, 'order')).toMatchObject([{ unit: 'b0', change: 'delayed' }]);
  });
  it('Not Yet stands a fallen teammate up, once per battle', () => {
    const { state, events } = given('notYet');
    expect(only(events, 'revive')).toEqual([{ t: 'revive', unit: 'a2', hp: 4000 * effectIn('notYet', 'revive').share, by: 'a0' }]);
    const later = fell(passRound(state).state, 'a2');
    captain(later).resolve = RESOLVE.most;
    expect(blockedBy(later, 0, 'notYet')).toBe('Only once per battle');
  });
  it('Not Yet picks the one it is given for, when two have fallen', () => {
    const state = fell(fell(field(), 'a1'), 'a2');
    expect(() => act(state, say('notYet'))).toThrow('Pick who the command is for');
    for (const id of ['a1', 'a2']) expect(only(act(state, say('notYet', id)).events, 'revive')).toMatchObject([{ unit: id }]);
  });
  it('All Hands has everybody strike one foe', () => {
    const { events } = given('allHands');
    expect(hitsOn(events, 'b0').map(({ by }) => by)).toEqual(['a0', 'a1', 'a2']);
    const plain = dealt(field());
    expect(dealt(field(), say('allHands', 'b0')) / plain).toBeCloseTo(effectIn('allHands', 'muster').power, 1);
  });
  it('All Hands leaves those alone who cannot act', () => {
    for (const over of [{ status: { kind: 'sleep' as const, turns: 2 } }, { broken: true, guard: 0 }, { conditions: [condition('tipped', 0)] }]) {
      const state = field();
      Object.assign(unit(state, 'a1'), over);
      expect(hitsOn(act(state, say('allHands', 'b0')).events, 'b0').map(({ by }) => by)).toEqual(['a0', 'a2']);
    }
  });
  it('All Hands on a foe with a Last Spark can cost the one who acts its turn', () => {
    const start = (hp: number) => {
      const state = battle([fighter('TBoy', { spd: 900 }), dummy(800)], [fighter('Shortfuse', { spd: 2 }), dummy(1)], { commands: [['allHands'], null], ahead: FULL });
      unit(state, 'a0').hp = hp;
      unit(state, 'b0').hp = 1;
      return act(state, say('allHands', 'b0'));
    };
    const down = start(1);
    expect(only(down.events, 'tip')).toMatchObject([{ unit: 'a0', up: false }]);
    expect(down.state.order[down.state.turn]).toBe('a1');
    expect(conditions(unit(down.state, 'a0'))).toContain('tipped');
    expect(start(4000).state.order[0]).toBe('a0');
  });
  it('All Hands can end the battle, and then no turn is left', () => {
    const state = battle(trio(), [dummy(1)], { commands: [['allHands'], null], ahead: FULL });
    unit(state, 'b0').hp = 1;
    const { state: over, events } = act(state, say('allHands', 'b0'));
    expect(over.winner).toBe(0);
    expect(events.at(-1)).toEqual({ t: 'end', winner: 0 });
    expect(() => applyAction(over, 0, defend)).toThrow('The battle is over');
  });
  it('Come About sends the teammates next, and shortens every cooldown', () => {
    const state = battle([dummy(900), dummy(2), dummy(1)], [dummy(800), dummy(700)], { commands: [['comeAbout'], null] });
    for (const id of ['a0', 'a1']) unit(state, id).skills[0]!.cooldown = 3;
    expect(state.order).toEqual(['a0', 'b0', 'b1', 'a1', 'a2']);
    const { state: after } = act(state, say('comeAbout'));
    expect(after.order).toEqual(['a0', 'a1', 'a2', 'b0', 'b1']);
    for (const id of ['a0', 'a1']) expect(unit(after, id).skills[0]!.cooldown).toBe(2);
  });
  it('Turn the Tide moves Momentum from one side to the other', () => {
    const state = field();
    state.momentum = [50, 50];
    expect(given('turnTide', state).state.momentum).toEqual([85, 30]);
    state.momentum = [90, 5];
    expect(given('turnTide', state).state.momentum).toEqual([100, 0]);
  });
});

describe('who hears it falls', () => {
  // A foe acts right after the hearer, another one now or last
  const scene = (id: 'press' | 'brace', other = 1) => {
    const state = battle([dummy(900), dummy(700), dummy(600)], [dummy(800), dummy(other)], { commands: [[id], null] });
    unit(state, 'a0').hp = 1;
    const spoken = act(act(state, say(id)).state, attack()).state;
    unit(spoken, 'a0').barrier = 0;
    const step = act(spoken, attack('a0'));
    expect(only(step.events, 'faint')).toMatchObject([{ unit: 'a0' }]);
    return step.state;
  };
  it('keeps the word of the captain with the others for a while', () => {
    const state = scene('brace', 750);
    expect(activeUnit(state)!.id).toBe('b1');
    expect(['a1', 'a2'].map((id) => conditions(unit(state, id)))).toEqual([['braced'], ['braced']]);
  });
  it('still gives each teammate its one turn of Press', () => {
    let state = scene('press');
    for (const id of ['a1', 'a2']) {
      expect(activeUnit(state)!.id).toBe(id);
      expect(conditions(unit(state, id)), id).toContain('pressed');
      state = act(state, attack()).state;
    }
  });
  it.each(['press', 'brace'] as const)('does not make %s last forever', (id) => {
    let state = scene(id);
    for (let round = 0; round < 2; round++) state = passRound(state).state;
    expect(state.units.flatMap(conditions)).toEqual([]);
  });
  it('ends it with the last one standing', () => {
    const state = battle([dummy(900)], [dummy(800)], { commands: [['brace'], null] });
    const spoken = act(act(state, say('brace')).state, attack()).state;
    Object.assign(unit(spoken, 'a0'), { hp: 1, barrier: 0 });
    expect(act(spoken, attack('a0')).state.winner).toBe(1);
  });
});

describe('Resolve', () => {
  it('starts at 2 and grows by 1 each round, up to 5', () => {
    let state = battle(trio(), [dummy(1)], { commands: [['press'], ['brace']] });
    const seen = [captain(state).resolve];
    const events: BattleEvent[] = [];
    for (let round = 0; round < 5; round++) {
      const step = passRound(state);
      state = step.state;
      events.push(...step.events);
      seen.push(captain(state).resolve);
      expect(captain(state, 1).resolve).toBe(captain(state).resolve);
    }
    expect(seen).toEqual([2, 3, 4, 5, 5, 5]);
    expect(only(events, 'resolve')).toHaveLength(6);
  });
  it('grows by 1 when a teammate falls, and not for the other side', () => {
    const state = battle(trio(), [dummy(1), dummy(0)], { commands: [['press'], ['brace']] });
    const turn = until(state, 'b0').state;
    Object.assign(unit(turn, 'a1'), { hp: 1, barrier: 0 });
    const step = act(turn, attack('a1'));
    expect(only(step.events, 'resolve')).toEqual([{ t: 'resolve', side: 0, value: 3 }]);
    expect([captain(step.state).resolve, captain(step.state, 1).resolve]).toEqual([3, 2]);
  });
  it('can start higher, but never above the most', () => {
    expect([0, 1, 2, 9].map((resolve) => captain(field(['press'], { resolve })).resolve)).toEqual([2, 3, 4, 5]);
  });
  it('is nothing to a side without a captain', () => {
    const state = battle(trio(), [dummy(1)]);
    expect(state.captains).toEqual([null, null]);
    expect(only(passRound(state).events, 'resolve')).toEqual([]);
    expect(captainView(state, 0)).toBeNull();
  });
});

describe('what cannot be said', () => {
  const blocked = (state: BattleState, id: CommandId) => captainView(state, 0)!.commands.find((command) => command.id === id)!.blocked;
  it('has a reason the player can read, and the server gives the same one', () => {
    const state = field(['press', 'notYet', 'mend'], { resolve: 0 });
    expect(blocked(state, 'press')).toBeNull();
    expect(blocked(state, 'notYet')).toBe('Needs 4 Resolve');
    captain(state).resolve = RESOLVE.most;
    expect(blocked(state, 'notYet')).toBe('Nobody has fallen');
    expect(() => act(state, say('notYet', 'a1'))).toThrow('Nobody has fallen');
    expect(() => act(state, say('toll', 'b0'))).toThrow('You do not have that command with you');
    const spoken = act(state, say('press')).state;
    expect(captainView(spoken, 0)!.spoken).toBe(true);
    expect(blocked(spoken, 'mend')).toBe('One command each round');
    const next = passRound(spoken).state;
    expect(captainView(next, 0)).toMatchObject({ spoken: false, resolve: 4, most: 5 });
    expect([blocked(next, 'press'), blocked(next, 'mend')]).toEqual(['Ready again in 2 rounds', null]);
    expect(captainView(next, 0)!.commands[0]).toMatchObject({ id: 'press', restLeft: 2 });
  });
  it('leaves everything as it was', () => {
    const state = field(['mend', 'toll', 'notYet']);
    const before = structuredClone(state);
    for (const [id, target] of [['mend', 'b0'], ['mend', undefined], ['toll', 'a1'], ['toll', 'x9'], ['notYet', 'a1']] as const) expect(() => act(state, say(id, target))).toThrow(IllegalAction);
    expect(state).toEqual(before);
  });
  it('is said by nobody but the side whose turn it is', () => {
    const state = battle(trio(), [dummy(1)], { commands: [['press'], ['press']] });
    expect(() => applyAction(state, 1, say('press'))).toThrow('It is not your turn');
    const theirs = until(state, 'b0').state;
    expect(() => applyAction(theirs, 0, say('press'))).toThrow('It is not your turn');
    expect(conditions(unit(applyAction(theirs, 1, say('press')).state, 'b0'))).toEqual(['pressed']);
  });
  it('needs no aim when only one can be meant', () => {
    const state = battle([dummy(900)], [dummy(1)], { commands: [['toll', 'mend'], null] });
    expect(act(state, say('toll')).events[0]).toMatchObject({ target: 'b0' });
    unit(state, 'a0').hp = 100;
    expect(unit(act(state, say('mend')).state, 'a0').hp).toBe(1100);
  });
  it('reaches past a taunt, but finds nobody who hides', () => {
    const state = field(['toll']);
    unit(state, 'b1').taunting = true;
    unit(state, 'b2').hidden = true;
    expect(act(state, say('toll', 'b0')).events[0]).toMatchObject({ target: 'b0' });
    expect(() => act(state, say('toll', 'b2'))).toThrow('Pick who the command is for');
  });
  it('can be said by somebody who is Muffled or lured', () => {
    const state = field(['press']);
    Object.assign(unit(state, 'a0'), { conditions: [condition('muffled', 1, 2, 'b0')], luredTo: 'b1' });
    expect(() => act(state, say('press'))).not.toThrow();
  });
});

describe('a captain of the AI', () => {
  const rival = (commands: CommandId[] = RIVAL_COMMANDS, resolve = 5) => {
    const { state } = begin(trio(), [dummy(950), dummy(850), dummy(750)], { commands: [null, commands] });
    captain(state, 1).resolve = resolve;
    return state;
  };
  it('speaks during a real battle, within the same rules', () => {
    let said = 0;
    for (let seed = 1; seed <= 6; seed++) {
      let state = battle([dummy(900, { stats: { hp: 3000, atk: 300, def: 200, spd: 900 } }), dummy(800), dummy(700)], [fighter('Slagbuck', { spd: 950 }), fighter('Halcyora', { spd: 850 }), dummy(750)], { ai: 'elite', seed, commands: [null, RIVAL_COMMANDS] });
      let [round, words] = [state.round, 0];
      for (let turns = 0; turns < 45 && state.winner === null; turns++) {
        const step = act(state, attack(state.units.find(({ side, hp, taunting }) => side === 1 && hp > 0 && taunting)?.id ?? state.units.find(({ side, hp }) => side === 1 && hp > 0)!.id));
        for (const event of step.events) {
          if (event.t === 'round') [round, words] = [event.round, 0];
          if (event.t !== 'command') continue;
          expect(event.side).toBe(1);
          expect(RIVAL_COMMANDS).toContain(event.id);
          words += 1;
          expect(words, `round ${round}`).toBe(1);
          said += 1;
        }
        state = step.state;
        checkSound(state, step.events);
      }
    }
    expect(said).toBeGreaterThan(6);
  });
  it('says nothing without a captain, without Resolve or while the words rest', () => {
    const speaker = (state: BattleState) => chooseCommand(state, unit(state, 'b0'));
    const hurt = rival();
    for (const each of hurt.units) each.hp = 900;
    expect(speaker(hurt)).not.toBeNull();
    captain(hurt, 1).resolve = 1;
    expect(speaker(hurt)).toBeNull();
    captain(hurt, 1).resolve = 5;
    for (const slot of captain(hurt, 1).commands) slot.readyIn = hurt.round + 1;
    expect(speaker(hurt)).toBeNull();
    hurt.captains = [null, null];
    expect(speaker(hurt)).toBeNull();
  });
  it('keeps healing for the hurt, and heals the one who needs it', () => {
    const state = rival(['mend']);
    expect(chooseCommand(state, unit(state, 'b0'))).toBeNull();
    unit(state, 'b2').hp = 400;
    expect(chooseCommand(state, unit(state, 'b0'))).toEqual({ id: 'mend', target: 'b2', gain: expect.any(Number) });
  });
  it('calls somebody back, and has all hands finish a foe', () => {
    const state = fell(rival(['notYet']), 'b1');
    expect(chooseCommand(state, unit(state, 'b0'))).toMatchObject({ id: 'notYet', target: 'b1' });
    const strong = rival(['allHands']);
    for (const each of strong.units) Object.assign(each, { atk: 600 });
    unit(strong, 'a1').hp = 300;
    expect(chooseCommand(strong, unit(strong, 'b0'))).toMatchObject({ id: 'allHands', target: 'a1' });
  });
  it('changes nothing by thinking', () => {
    const state = rival(COMMAND_IDS);
    const before = structuredClone(state);
    for (const id of ['b0', 'b1', 'b2']) chooseCommand(state, unit(state, id));
    expect(state).toEqual(before);
  });
});
