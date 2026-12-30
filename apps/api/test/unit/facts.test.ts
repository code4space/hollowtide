import { describe, expect, it } from 'vitest';
import type { FactIcon } from '@hollowtide/contracts';
import { COMMANDS, COMMAND_IDS } from '../../src/content/captain.js';
import { unfolded, type EffectKind, type SkillEffect } from '../../src/content/effects.js';
import { explain } from '../../src/content/facts.js';
import { KITS } from '../../src/content/kits.js';
import { ROSTER, type KitId } from '../../src/content/roster.js';
import { ELEMENT_SKILLS, elementSkill, skillsFor, ultimateOf } from '../../src/content/skills.js';
import { SUMMONS } from '../../src/content/summons.js';
import { battleView } from '../../src/engine/view.js';
import { numbersIn } from './ability-kit.js';
import { battle, dummy, fighter, firstOf, lastOf } from './combat-kit.js';

const ICONS: FactIcon[] = ['damage', 'heal', 'barrier', 'buff', 'debuff', 'status', 'momentum', 'tempo', 'guard', 'weather', 'summon', 'stance', 'special'];
const KIT_IDS = Object.keys(KITS) as KitId[];
const ROLES = ['Tanker', 'Combat', 'Support'] as const;
interface Entry { name: string; effects: SkillEffect[] }
const ABILITIES: Entry[] = [
  ...KIT_IDS.flatMap((kit) => [KITS[kit].knack, skillsFor(firstOf(kit))[2], ...(KITS[kit].signature.grown ? [{ ...skillsFor(lastOf(kit))[2], name: `${KITS[kit].signature.name}, grown` }] : []), ultimateOf({ kit })]),
  ...Object.values(ELEMENT_SKILLS).flatMap(({ element }) => ROLES.map((role) => ({ ...elementSkill(element!, role), name: `${ELEMENT_SKILLS[element!].name}, ${role}` }))),
  ...COMMAND_IDS.map((id) => COMMANDS[id]),
];
const numbersOf = (effects: SkillEffect[]) => explain(effects).flatMap(({ text }) => [...text.matchAll(/(\d+)%/g)].map(([, value]) => Number(value)));

describe('the facts', () => {
  it.each(ABILITIES)('of $name say something for every effect', ({ effects }) => {
    expect(effects.length).toBeGreaterThan(0);
    for (const effect of effects) expect(explain([effect]), effect.kind).not.toEqual([]);
    for (const { icon, text } of explain(effects)) {
      expect(ICONS).toContain(icon);
      expect(text.length).toBeGreaterThan(4);
      expect(text.length).toBeLessThan(150);
      expect(text).not.toMatch(/undefined|NaN|null|\[object|\u2014|\.$| {2}/);
    }
  });
  it.each(ABILITIES)('of $name hide no number', ({ effects }) => {
    // A grown critical chance and a full defence go by words
    const told = effects.flatMap((effect) => numbersIn(effect).told).filter((value) => value !== 100);
    expect(numbersOf(effects)).toEqual(expect.arrayContaining(told));
  });
  it('cover every kind of effect in the game', () => {
    const kinds = new Set(ABILITIES.flatMap(({ effects }) => unfolded(effects).map(({ kind }) => kind)));
    const made: EffectKind[] = ['volley', 'summon', 'encore', 'revive', 'feast', 'ripen', 'again', 'anchor', 'chip', 'muster'];
    for (const kind of made) expect(kinds).toContain(kind);
    expect(kinds.size).toBeGreaterThan(40);
  });
  it('follow the numbers, not a text beside them', () => {
    expect(explain([{ kind: 'volley', power: 0.41, shots: 3 }])).toEqual([{ icon: 'damage', text: '3 shots of 41%, random foes' }]);
    expect(explain([{ kind: 'hit', power: 1.23, to: 'foes', guardDamage: 2 }]).map(({ text }) => text)).toEqual(['123% damage, every foe', 'Chips 2 more Guard']);
    expect(explain([{ kind: 'later', style: 'area', effects: [{ kind: 'heal', share: 0.17, to: 'team' }] }])[0]).toEqual({ icon: 'heal', text: 'Next turn: Restores 17% HP, whole team' });
    for (const [id, { name, description }] of Object.entries(SUMMONS)) {
      expect(explain([{ kind: 'summon', id: id as keyof typeof SUMMONS, rounds: 3 }])).toEqual([{ icon: 'summon', text: `${name}, 3 rounds: ${description}` }]);
    }
  });
  it('tell what happens instead when nobody has fallen', () => {
    const { effects } = ultimateOf({ kit: 'mopewing' });
    expect(explain(effects).map(({ text }) => text).join()).toMatch(/Attack Up/);
    expect(explain(COMMANDS.notYet.effects)).toHaveLength(1);
  });
  it('reach the player with every skill, ultimate and command', () => {
    for (const species of ROSTER) {
      const state = battle([fighter(species)], [dummy()], { commands: [COMMAND_IDS, null] });
      const { units: [own], captain } = battleView(state, 0, { id: 'x', mode: 'normal', version: 0, rewards: null, islandId: null });
      expect(own!.skills).toHaveLength(3);
      for (const { facts } of [...own!.skills, own!.ultimate!, ...captain!.commands]) expect(facts.length).toBeGreaterThan(0);
    }
  });
});
