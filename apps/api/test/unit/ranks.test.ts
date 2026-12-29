import { describe, expect, it } from 'vitest';
import { FUSE_GROWS } from '../../src/content/conditions.js';
import type { SkillEffect } from '../../src/content/effects.js';
import { explain } from '../../src/content/facts.js';
import { ARRIVAL_KITS } from '../../src/content/kits/arrivals.js';
import { KITS } from '../../src/content/kits.js';
import { MASTERIES } from '../../src/content/masteries.js';
import { measuresOf } from '../../src/content/measures.js';
import { boostAt, MASTERY_FROM, RANK_PRICES, rankPrice, rankUpOf, rungsOf, trained, TOUCH_AT } from '../../src/content/ranks.js';
import { ROSTER, type KitId } from '../../src/content/roster.js';
import { ELEMENT_SKILLS, MAX_SKILL_RANK, RANK_BONUS, skillsFor, type SkillDef } from '../../src/content/skills.js';
import { isGreatBeast, type Species } from '../../src/content/species.js';
import { strengthened, withSummoned } from '../../src/content/strength.js';
import { touchOf } from '../../src/content/touches.js';
import { SIDE_HIT } from '../../src/engine/damage.js';
import { skillDef } from '../../src/engine/rules.js';
import type { BattleState, Unit, UnitSetup } from '../../src/engine/types.js';
import { battleView } from '../../src/engine/view.js';
import { act, attack, battle, cast, condition, defend, dummy, fighter, firstOf, hitsOn, lastOf, only, unit, until } from './combat-kit.js';

const FULL_BOOST = 1 + (MAX_SKILL_RANK - 1) * RANK_BONUS;
const ROOMY = { hp: 90_000, atk: 300, def: 250 };
const strong = (spd: number): Partial<UnitSetup> => ({ stats: { ...ROOMY, spd } });

// Everything an ability may ask for is there, and nobody can fall
function field(species: Species, skillId: string, rank: number, seed: number): BattleState {
  const team = [fighter(species, { ...strong(900), skillRanks: { [skillId]: rank } }), dummy(0, strong(500)), dummy(0, strong(400))];
  const state = battle(team, [dummy(0, strong(3)), dummy(0, strong(2)), dummy(0, strong(1))], { seed: seed * 97 });
  for (const each of state.units) Object.assign(each, { hp: 40_000, wounds: [[101, 20_000]] });
  unit(state, 'a1').conditions = [condition('defDown', 0.3)];
  unit(state, 'b0').status = { kind: 'poison', turns: 3 };
  unit(state, 'b1').status = { kind: 'burn', turns: 3 };
  state.momentum = [20, 60];
  // Even whoever starts late is up here
  state.order = ['a0', ...state.order.filter((id) => id !== 'a0')];
  return state;
}
const total = <T>(items: T[], value: (item: T) => number) => items.reduce((sum, item) => sum + value(item), 0);
const spells = ({ units }: BattleState) => total(units.flatMap(({ conditions }) => conditions), ({ amount }) => amount);
const screens = ({ units }: BattleState) => total(units.flatMap(({ conditions }) => conditions), ({ stock = 0 }) => stock);
// What a late move will do, read from what it waits with
const waiting = ({ units }: BattleState) => total(units.flatMap(({ late = [] }) => late), ({ boost, effects }) => boost * total(effects, (effect) => ('power' in effect ? effect.power ?? 0 : 0)));
const stored = ({ units }: BattleState) => total(units, ({ next }: Unit) => 1 + (next?.power ?? 0));

// Sizes of what one cast does, by kind
function yields(species: Species, slot: 0 | 1 | 2, rank: number): number[] {
  const skill = skillsFor(species)[slot];
  const sizes = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let seed = 1; seed <= 12; seed++) {
    const before = field(species, skill.id, rank, seed);
    const { state, events } = act(before, { type: 'skill', skillId: skill.id, target: skill.target === 'enemy' ? 'b0' : skill.target === 'ally' ? 'a1' : 'a0' });
    const healed = only(events, 'heal').filter(({ by }) => by === 'a0');
    [
      total(only(events, 'damage').filter(({ by, source }) => by === 'a0' && source === 'hit'), ({ amount }) => amount), total(healed, ({ amount }) => amount), total(only(events, 'barrier'), ({ amount }) => amount),
      spells(state) - spells(before), stored(state) - stored(before), state.momentum[0] - state.momentum[1], screens(state), waiting(state),
    ].forEach((size, i) => { sizes[i]! += size; });
  }
  return sizes;
}

describe('a rank', () => {
  const kits = Object.keys(KITS) as KitId[];
  const cases = kits.flatMap((kit) => [...new Set([firstOf(kit), lastOf(kit)])].flatMap((species) => ([0, 2] as const).map((slot) => [species.name, skillsFor(species)[slot].name, species, slot] as const)));
  const elements = Object.values(ELEMENT_SKILLS).map(({ id, name }) => {
    const species = kits.map(lastOf).find((each) => skillsFor(each)[1].id === id)!;
    return [species.name, name, species, 1] as const;
  });
  it.each([...cases, ...elements])('of %s makes %s do more', (_, __, species, slot) => {
    const [plain, mastered] = [yields(species, slot, 1), yields(species, slot, MAX_SKILL_RANK)];
    const gains = plain.map((size, i) => (size > 0 ? mastered[i]! / size : mastered[i]! > 0.01 ? Infinity : 0));
    expect(Math.max(...gains)).toBeGreaterThan(1 + (FULL_BOOST - 1) / 2);
  });
  it('makes the critical hit of Snowblind harder', () => {
    const crit = (rank: number) => {
      const start = battle([fighter('Stoatiletto', { spd: 900, skillRanks: { snowblind: rank } })], [dummy()]);
      const ready = until(act(act(start, cast('snowblind', 'a0')).state, defend).state, 'a0').state;
      return hitsOn(act(ready, attack()).events, 'b0')[0]!;
    };
    const [plain, mastered] = [crit(1), crit(MAX_SKILL_RANK)];
    expect([plain.crit, mastered.crit]).toEqual([true, true]);
    expect(mastered.amount / plain.amount).toBeCloseTo(FULL_BOOST, 1);
  });
});

// Every ability anybody can have, in each of its shapes
const ABILITIES: { of: Species; skill: SkillDef }[] = [...new Map(ROSTER.flatMap((of) => skillsFor(of).map((skill) => [`${skill.id}:${of.role}:${of.grown}`, { of, skill }] as const))).values()];
const RANKS = [1, 2, 3, 4, 5, 6, 7, 8];
const inside = (effects: SkillEffect[]): SkillEffect[] => effects.flatMap((effect) => [effect, ...inside(effect.kind === 'later' ? effect.effects : effect.kind === 'snuff' ? effect.gives : effect.kind === 'revive' ? effect.otherwise : effect.kind === 'mishap' ? effect.ways : [])]);
// All numbers an ability works with, the ones in objects as well
const numbersOf = (value: object): number[] => Object.values(value).flatMap((each: unknown) => (typeof each === 'number' ? [each] : each && typeof each === 'object' ? numbersOf(each) : []));
const found = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map(([, number]) => Number(number));
const isOld = (species: Species) => !(species.kit in ARRIVAL_KITS) && !isGreatBeast(species) && species.source !== 'part';
const CARD = { id: 'fight', mode: 'normal', version: 0, rewards: null, islandId: null } as const;

describe('an ability at a rank', () => {
  it('is itself at rank 1, and grows 8% a rank after that', () => {
    for (const { skill } of ABILITIES) {
      expect(trained(skill, 1)).toBe(skill);
      for (const rank of RANKS) for (const [i, effect] of skill.effects.entries()) {
        const now = trained(skill, rank).effects[i]!;
        expect(now.kind, skill.name).toBe(effect.kind);
        if (effect.kind === 'hit' && now.kind === 'hit') expect(now.power, skill.name).toBeCloseTo(effect.power * boostAt(rank));
        if (effect.kind === 'barrier' && now.kind === 'barrier') expect(now.scale, skill.name).toBeCloseTo(effect.scale * boostAt(rank));
        if (effect.kind === 'heal' && now.kind === 'heal') expect(now.share, skill.name).toBeGreaterThanOrEqual(effect.share * boostAt(rank) - 1e-9);
      }
    }
  });
  it('never gets weaker with a rank', () => {
    for (const { skill } of ABILITIES) for (const rank of RANKS.slice(1)) {
      const [before, after] = [trained(skill, rank - 1), trained(skill, rank)];
      expect(after.cooldown).toBeLessThanOrEqual(before.cooldown);
      for (const { label, value } of measuresOf(before)) {
        const now = measuresOf(after).find((each) => each.label === label);
        expect(now, `${skill.name} loses ${label}`).toBeDefined();
        const less = label.startsWith('Costs') || label === 'Cooldown';
        const [was, is] = [found(value, /(\d+)(?!.*\d)/g)[0] ?? 0, found(now!.value, /(\d+)(?!.*\d)/g)[0] ?? 0];
        expect(less ? was >= is : is >= was, `${skill.name}, ${label}: ${value} to ${now!.value}`).toBe(true);
      }
    }
  });
  it('says only numbers that it works with', () => {
    for (const { skill } of ABILITIES) for (const rank of RANKS) {
      const { description, effects, cooldown } = trained(skill, rank);
      const parts = strengthened(withSummoned(inside(effects)), 1);
      const numbers = numbersOf(parts);
      const shares = [...numbers, FUSE_GROWS, SIDE_HIT].map((value) => Math.round(value * 100));
      // What a role adds on top is no total
      const plain = description.replace(`. ${MASTERIES[skill.id]?.text}`, '').replace('. A critical hit is 15% more likely', '');
      for (const percent of found(plain, /(\d+)%/g)) expect(shares, `${skill.name} at ${rank}: ${plain}`).toContain(percent);
      for (const amount of found(plain, /(\d+) Momentum/g)) expect(numbers, `${skill.name} at ${rank}: ${plain}`).toContain(amount);
      const lasting = parts.flatMap((part) => ('turns' in part ? [part.turns] : []));
      for (const turns of found(plain, /[Ff]or (\d+) turns?/g)) expect(lasting, `${skill.name} at ${rank}: ${plain}`).toContain(turns);
      expect(plain).not.toMatch(/\ban? (?=(8\d?|11|18)%)(?<!an )|\ban (?!(8\d?|11|18)%)\d/);
      expect(cooldown).toBeGreaterThanOrEqual(0);
    }
  });
  it('has facts and measures with the numbers of its effects, each told once', () => {
    for (const { skill } of ABILITIES) for (const rank of RANKS) {
      const ability = trained(skill, rank);
      const facts = explain(ability.effects).map(({ text }) => text).join(' | ');
      const measures = measuresOf(ability);
      expect(new Set(measures.map(({ label }) => label)).size, `${skill.name}: ${measures.map(({ label }) => label).join(', ')}`).toBe(measures.length);
      for (const effect of ability.effects) {
        if (effect.kind === 'hit') expect(facts).toContain(`${Math.round(effect.power * 100)}% damage`);
        if (effect.kind === 'heal' && effect.share) expect(facts).toContain(`Restores ${Math.round(effect.share * 100)}% HP`);
        if (effect.kind === 'momentum') expect(facts).toContain(`+${effect.amount} Momentum`);
        if (effect.kind === 'hit') expect(measures.find(({ label }) => label === 'Damage')!.value).toContain(`${Math.round(effect.power * 100)}%`);
      }
    }
  });
  it('is what the engine uses and the card shows', () => {
    for (const { of, skill } of ABILITIES) for (const rank of [1, 3, 5]) {
      const state = battle([fighter(of, { spd: 900, skillRanks: { [skill.id]: rank } })], [dummy()]);
      const used = skillDef(unit(state, 'a0'), skill.id)!;
      const plain = skillsFor(unit(state, 'a0')).find(({ id }) => id === skill.id)!;
      expect(used).toEqual(trained(plain, rank));
      const shown = battleView(state, 0, CARD).units.find(({ id }) => id === 'a0')!.skills.find(({ id }) => id === skill.id)!;
      expect(shown).toMatchObject({ description: used.description, facts: explain(used.effects) });
    }
  });
  it('hits as much harder as its card says', () => {
    const hitters = ABILITIES.filter(({ skill }) => skill.effects.some(({ kind }) => kind === 'hit') && skill.target === 'enemy');
    let measured = 0;
    for (const { of, skill } of hitters) {
      const [plain, better] = [1, 4].map((rank) => {
        const state = battle([fighter(of, { ...strong(900), skillRanks: { [skill.id]: rank } })], [dummy(1, strong(1))], { seed: 5 });
        state.order = ['a0', ...state.order.filter((id) => id !== 'a0')];
        return hitsOn(act(state, cast(skill.id)).events, 'b0')[0];
      });
      if (!plain || !better || plain.crit !== better.crit || plain.amount < 40) continue;
      measured++;
      expect(better.amount / plain.amount, skill.name).toBeCloseTo(boostAt(4), 1);
    }
    expect(measured).toBeGreaterThan(hitters.length / 2);
  });
});

describe('what ranks open', () => {
  it('a new touch at rank 3 for every ability', () => {
    for (const { skill } of ABILITIES) {
      const { name, text, adds } = touchOf(skill);
      expect(adds(skill), skill.name).not.toEqual({});
      const [rung] = rungsOf(skill, 2);
      expect(rung).toEqual({ rank: TOUCH_AT, name, text, reached: false });
      // Without the touch, rank 3 is only 8% more
      expect(measuresOf(trained(skill, 3)), skill.name).not.toEqual(measuresOf({ ...skill, effects: strengthened(skill.effects, boostAt(3)) }));
    }
  });
  it('a mastery at rank 5 for every ability of the families that were here', () => {
    for (const { of, skill } of ABILITIES.filter((each) => isOld(each.of))) {
      const mastery = MASTERIES[skill.id];
      expect(mastery, `${of.name}: ${skill.name}`).toBeDefined();
      expect(rungsOf(skill, 5)[1]).toEqual({ rank: MASTERY_FROM, name: mastery!.name, text: mastery!.text, reached: true });
    }
  });
  it('masteries that say what they do, in a few words', () => {
    for (const [id, { name, text, add = [] }] of Object.entries(MASTERIES)) {
      expect(`${name}${text}`, id).not.toMatch(/\u2014|\.$/);
      expect(name.length, id).toBeLessThanOrEqual(24);
      expect(text.length, id).toBeLessThanOrEqual(80);
      if (!add.length) continue;
      const numbers = numbersOf(add);
      for (const percent of found(text, /(\d+)%/g)) expect(numbers.map((value) => Math.round(value * 100)), id).toContain(percent);
      for (const amount of found(text, /(\d+) Momentum/g)) expect(numbers, id).toContain(amount);
      for (const turns of found(text, /for (\d+) turns?/g)) expect(numbers, id).toContain(turns);
    }
    const names = Object.values(MASTERIES).map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  });
  it('masteries that change the ability, and never twice the same in a family', () => {
    const gist = (text: string) => text.replace(/\d+/g, 'n').replace('another ', '');
    for (const species of ROSTER.filter(isOld)) {
      const texts = skillsFor(species).map((skill) => gist(MASTERIES[skill.id]!.text));
      expect(new Set(texts).size, `${species.name}: ${texts.join(' / ')}`).toBe(3);
      for (const skill of skillsFor(species)) {
        expect(trained(skill, 5).description, skill.name).toContain(MASTERIES[skill.id]!.text);
        expect(trained(skill, 5).effects, skill.name).not.toEqual(trained({ ...skill, id: 'none' }, 5).effects);
      }
    }
  });
});

describe('the next rank', () => {
  const { skill } = ABILITIES[0]!;
  it('costs dust, and echoes for the last two', () => {
    expect([2, 3, 4, 5].map((rank) => rankPrice(rank))).toEqual([{ dust: 40, echoes: 0 }, { dust: 120, echoes: 0 }, { dust: 240, echoes: 2 }, { dust: 400, echoes: 4 }]);
    expect(rankPrice(5, 0.2)).toEqual({ dust: 320, echoes: 4 });
    expect(Object.keys(RANK_PRICES)).toHaveLength(MAX_SKILL_RANK - 1);
  });
  it('tells each number before and after, and what opens', () => {
    const lance = { ...skill, id: 'test', slot: 'element' as const, cooldown: 2, target: 'enemy' as const, effects: [{ kind: 'hit' as const, power: 1.4 }] };
    expect(rankUpOf(lance, 1)).toEqual({ rank: 2, dust: 40, echoes: 0, grows: [{ icon: 'damage', label: 'Damage', from: '140%', to: '151%' }], opens: null });
    expect(rankUpOf(lance, 2)).toMatchObject({ grows: [{ from: '151%', to: '162%' }, { label: 'Momentum', from: 'none', to: '5' }], opens: { name: touchOf(lance).name } });
    expect(rankUpOf(skill, 4)?.opens).toMatchObject({ name: MASTERIES[skill.id]!.name });
    expect(rankUpOf(skill, 5)).toBeNull();
  });
  it('shows a shorter wait where that is what opens', () => {
    const slow = ABILITIES.find(({ skill: { cooldown } }) => cooldown === 4)!.skill;
    expect(rankUpOf(slow, 2)!.grows).toContainEqual({ icon: 'tempo', label: 'Cooldown', from: '4', to: '3' });
  });
});
