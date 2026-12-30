import { describe, expect, it } from 'vitest';
import type { BattleEvent, VowId } from '@hollowtide/contracts';
import { VOWS, VOW_COUNTS } from '../../src/content/trials.js';
import type { BattleState } from '../../src/engine/types.js';
import { hearVow, letOut, newVow, vowKept, vowTip, vowView } from '../../src/engine/vow.js';
import { battle, dummy, fighter } from './combat-kit.js';

const EM_DASH = '\u2014';
function under(id: VowId, foes = 3): BattleState {
  const team = ['Brinepup', 'Cinderkid', 'Thimbloom'].map((name, i) => fighter(name, { creatureId: `c${i}` }));
  const state = battle(team, Array.from({ length: foes }, () => dummy()));
  return { ...state, vow: newVow(state, { id, creatureId: 'c0' }) };
}
const round = (number: number): BattleEvent => ({ t: 'round', round: number }) as BattleEvent;
const faint = (unit: string, by: string | null = null): BattleEvent => ({ t: 'faint', unit, by }) as BattleEvent;
const mark = (unit: string): BattleEvent => ({ t: 'condition', unit, id: 'marked' }) as BattleEvent;
const unmark = (unit: string): BattleEvent => ({ t: 'conditionEnd', unit, id: 'marked' }) as BattleEvent;
const win = (state: BattleState, ...events: BattleEvent[]) => { state.winner = 0; hearVow(state, events); return state; };
const hurt = (state: BattleState, left: number) => { for (const unit of state.units) if (unit.side === 0) unit.hp = unit.maxHp * left; };

describe('a vow', () => {
  it('belongs to the candidate, and is open until somebody wins', () => {
    const state = under('ownHands');
    expect(state.vow).toMatchObject({ keeper: 'a0', broken: null });
    expect(vowView(state)).toMatchObject({ id: 'ownHands', text: VOWS.ownHands.text, state: 'open', gauge: { value: 0, max: 3 } });
    expect(vowKept(state)).toBe(false);
  });
  it.each(Object.keys(VOWS) as VowId[])('%s is not kept by losing or giving up, and still tells what helps', (id) => {
    const state = under(id);
    state.winner = 1;
    expect(vowKept(state)).toBe(false);
    expect(vowView(state)).toMatchObject({ state: 'broken', text: `This one went to the reflection. ${vowTip(state)}` });
    expect(vowTip(state).length).toBeGreaterThan(20);
  });
  it('keeps the first reason when the fight is lost as well', () => {
    const state = under('nobodyFalls');
    hearVow(state, [round(4), faint('a1')]);
    state.winner = 1;
    expect(vowView(state)!.text).toMatch(/^Cinderkid went down in round 4\. Guard/);
  });
  it('is nothing in any other battle', () => {
    const state = battle([fighter('Brinepup')], [dummy()]);
    hearVow(state, [faint('a0')]);
    expect(vowView(state)).toBeNull();
  });
});

describe('Nobody Falls', () => {
  it('holds while all of them stand', () => expect(vowKept(win(under('nobodyFalls'), faint('b0', 'a0')))).toBe(true));
  it('breaks at the first who goes down, and says who and when', () => {
    const state = under('nobodyFalls');
    hearVow(state, [round(4), faint('a1', 'b0')]);
    expect(vowView(state)).toMatchObject({ state: 'broken', text: expect.stringMatching(/^Cinderkid went down in round 4\./) });
    expect(vowKept(win(state))).toBe(false);
  });
});

describe('Its Own Hands', () => {
  it('asks only for the last one', () => expect(vowKept(win(under('ownHands'), faint('b0', 'a1'), faint('b1', 'a2'), faint('b2', 'a0')))).toBe(true));
  it('names whoever was faster', () => {
    const state = win(under('ownHands'), faint('b0', 'a0'), faint('b1', 'a0'), faint('b2', 'a2'));
    expect(vowView(state)).toMatchObject({ state: 'broken', text: expect.stringMatching(/^Thimbloom landed the last blow, not Brinepup\./) });
  });
  it('does not take a poison for a hand', () => expect(vowView(win(under('ownHands'), faint('b2')))!.text).toMatch(/^Something else landed/));
});

describe('Everybody Whole', () => {
  it.each([[0.51, 'kept'], [0.5, 'broken']])('with %f of its HP is %s', (left, stand) => {
    const state = under('everybodyWhole');
    hurt(state, left);
    expect(vowView(win(state))).toMatchObject({ state: stand, gauge: { value: Math.round(left * 100), max: 100 } });
  });
  it('can still be mended before the end', () => {
    const state = under('everybodyWhole');
    hurt(state, 0.2);
    hearVow(state, []);
    expect(vowView(state)!.state).toBe('open');
  });
});

describe('Swallow the Dark', () => {
  it('counts what the candidate lets out, and nobody else', () => {
    const state = under('swallowTheDark');
    letOut(state, state.units.find(({ id }) => id === 'a1')!, 9);
    letOut(state, state.units.find(({ id }) => id === 'a0')!, VOW_COUNTS.swallowed - 1);
    expect(vowView(state)!.gauge).toMatchObject({ value: 3, max: 4 });
    letOut(state, state.units.find(({ id }) => id === 'a0')!, 1);
    expect(vowKept(win(state))).toBe(true);
  });
  it('says how much was missing', () => expect(vowView(win(under('swallowTheDark')))!.text).toContain('let out 0 of 4'));
});

describe('Let It Rise', () => {
  it.each([[5, false], [6, true], [9, true]])('won in round %i is %s', (at, kept) => {
    const state = under('letItRise');
    state.round = at;
    expect(vowKept(win(state, round(at)))).toBe(kept);
  });
  it('is no use when somebody is flat', () => {
    const state = under('letItRise');
    state.round = 8;
    hearVow(state, [round(8), faint('a2')]);
    expect(vowKept(win(state))).toBe(false);
  });
});

describe('Eyes on It', () => {
  it('wants each of them Marked at the end', () => expect(vowKept(win(under('eyesOnIt'), mark('b0'), faint('b0'), mark('b1'), mark('b2'), faint('b2'), faint('b1')))).toBe(true));
  it('breaks when the Mark has faded', () => {
    const state = under('eyesOnIt');
    hearVow(state, [round(3), mark('b1'), unmark('b1'), faint('b1')]);
    expect(vowView(state)).toMatchObject({ state: 'broken', text: expect.stringContaining('fell in round 3') });
  });
  it('does not mind who falls on the own side', () => {
    const state = under('eyesOnIt');
    hearVow(state, [faint('a1')]);
    expect(vowView(state)!.state).toBe('open');
  });
});

it('always tells what would have helped, without an em dash', () => {
  for (const id of Object.keys(VOWS) as VowId[]) {
    const state = under(id);
    if (id === 'everybodyWhole') hurt(state, 0.1);
    hearVow(state, [round(2), faint(id === 'eyesOnIt' ? 'b0' : 'a1')]);
    const text = vowView(win(state, faint('b2', 'a1')))!.text;
    expect(text.split('. ').length, id).toBeGreaterThan(1);
    expect(`${VOWS[id].name}${VOWS[id].text}${text}`, id).not.toContain(EM_DASH);
  }
});
