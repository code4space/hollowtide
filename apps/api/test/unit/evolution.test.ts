import { describe, expect, it } from 'vitest';
import type { Balances } from '@hollowtide/contracts';
import { KEEPSAKE_IDS } from '../../src/content/economy.js';
import type { MemoryKey } from '../../src/content/memories.js';
import { causes } from '../../src/content/crews.js';
import type { Cue } from '../../src/content/set-up.js';
import { TRIALS } from '../../src/content/trials.js';
import { EVOLUTIONS, pathsOf, type EvolutionNeed, type EvolutionPath } from '../../src/content/evolutions.js';
import { findIsland } from '../../src/content/islands.js';
import { NO_MARKS } from '../../src/content/mastery.js';
import { SPECIES, speciesNamed } from '../../src/content/species.js';
import type { CreatureRow } from '../../src/db/schema.js';
import { RESOURCES } from '../../src/economy/ledger.js';
import { evolutionViews, priceOf, stepsOf, textOf, type Deeds } from '../../src/modules/roster/evolution.js';

const purse = (amounts: Partial<Balances> = {}) => ({ ...Object.fromEntries(RESOURCES.map((resource) => [resource, 0])), ...amounts }) as Balances;
const creature = (species: string, values: Partial<CreatureRow> = {}): CreatureRow => ({
  id: 'c', playerId: 'p', speciesId: speciesNamed(species).id, level: 1, exp: 0, star: 1, temperament: 'even',
  roleSkillRank: 1, elementSkillRank: 1, signatureSkillRank: 1, memories: {}, affinity: 0, care: {}, look: {}, origin: null, trials: {}, exiledAt: null, caughtAt: new Date(), ...values,
});
const deeds = (values: Partial<Deeds> = {}): Deeds => ({ kin: [], owned: [], met: new Set(), towerBest: 0, secrets: 0, finished: () => false, knowledge: () => 0, found: () => false, balances: purse(), marks: () => NO_MARKS, away: new Map(), ...values });
const named = (...names: string[]) => names.map(speciesNamed);
const view = (row: CreatureRow, to: string, known = deeds()) => evolutionViews(row, known).find(({ speciesId }) => speciesId === speciesNamed(to).id)!;

describe('the paths', () => {
  it('lead exactly where the roster says, each form once', () => {
    for (const species of SPECIES) expect(pathsOf(species.id).map(({ to }) => to.id).sort(), species.name).toEqual([...species.evolvesTo].sort());
    expect(new Set(EVOLUTIONS.map(({ to }) => to.id)).size).toBe(EVOLUTIONS.length);
  });
  it('write every whisper and hint without numbers, names or an em dash', () => {
    const names = SPECIES.map(({ name }) => name);
    for (const { to, whisper, needs } of EVOLUTIONS) for (const line of [whisper, ...needs.map(({ hint }) => hint)]) {
      expect(line, to.name).not.toMatch(/\d|\u2014|[\u2018\u2019\u201c\u201d]/);
      expect(names.filter((name) => line.includes(name)), to.name).toEqual([]);
      expect(line.length, to.name).toBeLessThanOrEqual(130);
      expect(line, to.name).toMatch(/[.!?]$/);
    }
    expect(new Set(EVOLUTIONS.map(({ whisper }) => whisper)).size).toBe(EVOLUTIONS.length);
  });
  it('ask for a level, and for real places', () => {
    for (const { to, needs } of EVOLUTIONS) {
      expect(needs.filter(({ kind }) => kind === 'level'), to.name).toHaveLength(1);
      expect(new Set(needs.map(textOf)).size, to.name).toBe(needs.length);
      for (const need of needs) if (need.kind === 'island') expect(findIsland(need.island)).toBeDefined();
      if (to.source === 'branch' && to.name !== 'Nyumbra') expect(needs.some(({ kind }) => kind === 'keepsake'), to.name).toBe(true);
    }
    expect(new Set(EVOLUTIONS.flatMap(({ needs }) => needs.flatMap((need) => (need.kind === 'keepsake' ? [need.keepsake] : [])))).size).toBe(KEEPSAKE_IDS.length);
  });
});

const needsOf = (to: string) => EVOLUTIONS.find((path) => path.to.name === to)!.needs.map(({ hint: _, ...need }) => need);
describe('the great ones', () => {
  const great = EVOLUTIONS.filter((path) => path.great);
  const shared: EvolutionNeed['kind'][] = ['level', 'bond', 'trial', 'amber', 'echoes'];
  it('are all that lead to tier 6 and up, and nothing else', () => {
    expect(EVOLUTIONS.filter(({ to }) => to.tier >= 6)).toEqual(great);
    expect(great.every(({ from, to }) => pathsOf(to.id).length === 0 && from.tier < to.tier)).toBe(true);
  });
  it('ask what the table says for their tier, and never for dust', () => {
    for (const { to, needs } of great) {
      const asked = Object.fromEntries(needs.map(({ kind, target }) => [kind, target]));
      expect(asked, to.name).toMatchObject(to.tier === 7 ? { level: 42, bond: 3, trial: 1, amber: 3, echoes: 6 } : { level: 36, bond: 2, trial: 1, amber: 1, echoes: 3 });
      expect(asked.dust, to.name).toBeUndefined();
    }
  });
  it('each have a trial of their own', () => {
    expect(TRIALS.map(({ into }) => into.id)).toEqual(great.map(({ to }) => to.id));
    for (const { needs, to } of great) expect(needs).toContainEqual(expect.objectContaining({ kind: 'trial', into: to.id }));
  });
  it('tell what they share once the level is near, and keep the rest a riddle', () => {
    const early = view(creature('Crumbino', { level: 36 }), 'Breadnought').needs;
    expect(early.every(({ known }) => !known)).toBe(true);
    const near = view(creature('Crumbino', { level: 37 }), 'Breadnought').needs;
    expect(near.filter(({ known }) => known).map(({ kind }) => kind)).toEqual(shared);
  });
  it('can only ask for what an ability of the young one can do', () => {
    const leaves: Partial<Record<MemoryKey, Cue>> = { poisoned: 'poison', chilled: 'chill' };
    for (const { from, needs } of EVOLUTIONS) for (const need of needs) {
      const cue = need.kind === 'memory' ? leaves[need.memory] : undefined;
      if (cue) expect(causes(cue)(from), `${from.name} and ${cue}`).toBe(true);
    }
  });
});

describe('the newer paths', () => {
  it('ask what each story says', () => {
    expect(needsOf('Buoyant')).toContainEqual({ kind: 'find', find: 'missingU', target: 1 });
    expect(needsOf('Nyumbra')).toContainEqual({ kind: 'fed', taste: 'bitter', target: 6 });
    expect(needsOf('Nyamelody')).toContainEqual({ kind: 'fed', taste: 'sweet', target: 6 });
    expect(needsOf('Nyumbra')).toContainEqual({ kind: 'memory', memory: 'dusks', target: 3 });
    expect(needsOf('Mallardroit')).toContainEqual({ kind: 'memory', memory: 'struck', target: 25 });
    expect(needsOf('Eiderdowager')).toContainEqual({ kind: 'friend', family: 'Threadle', target: 1 });
    expect(needsOf('Telescopard')).toEqual(expect.arrayContaining([{ kind: 'secrets', target: 3 }, { kind: 'island', island: 'vane', target: 1 }]));
    for (const to of ['Vixtinguish', 'Elephanfare', 'Krakenopy', 'Finalizard', 'Floemperor', 'Loominous']) expect(needsOf(to), to).toHaveLength(2);
  });
  it('part by what it was fed, and Nyumbra takes a great deal more', () => {
    const [into, rich] = [speciesNamed('Nyumbra').id, deeds({ balances: purse({ bell: 1, amber: 3 }), marks: () => ({ echoes: 6, earned: 6 }) })];
    const grown = { level: 42, affinity: 5000, memories: { dusks: 3 }, trials: { [into]: { tries: 2, passed: true } } };
    const fed = (sweet: number, bitter: number, values: Partial<CreatureRow> = grown) => creature('Nyaminyut', { ...values, care: { fed: { sweet, bitter } } });
    const ready = (row: CreatureRow, known = rich) => evolutionViews(row, known).filter((path) => path.ready).map(({ species }) => species!.name);
    expect([ready(fed(6, 5)), ready(fed(5, 6)), ready(fed(5, 5)), ready(fed(6, 6))]).toEqual([['Nyamelody'], ['Nyumbra'], [], ['Nyumbra', 'Nyamelody']]);
    for (const less of [{ level: 41 }, { affinity: 0 }, { memories: { dusks: 2 } }, { trials: {} }]) expect(ready(fed(5, 6, { ...grown, ...less })), Object.keys(less)[0]).toEqual([]);
    expect(ready(fed(5, 6), deeds({ ...rich, marks: () => ({ echoes: 5, earned: 30 }) }))).toEqual([]);
    expect(ready(fed(5, 6), deeds({ ...rich, balances: purse({ amber: 2 }) }))).toEqual([]);
  });
});

const hint = 'A riddle.';
const pathWith = (need: EvolutionNeed): EvolutionPath => ({ from: speciesNamed('Cinderkid'), to: speciesNamed('Slagbuck'), whisper: '', needs: [need], great: false });
const stepOf = (need: EvolutionNeed, row: Partial<CreatureRow>, known: Partial<Deeds> = {}) => {
  const [{ progress, known: isKnown, met }] = stepsOf(pathWith(need), creature('Cinderkid', row), deeds(known)) as [ReturnType<typeof stepsOf>[number]];
  return [progress, isKnown, met];
};
describe('one need', () => {
  const lumen = named('Lampinch', 'Prismite', 'Halcyora', 'Medusong');
  it.each<[string, EvolutionNeed, [Partial<CreatureRow>, Partial<Deeds>, unknown[]][]]>([
    ['level, known five levels early', { kind: 'level', target: 18, hint }, [[{ level: 12 }, {}, [12, false, false]], [{ level: 13 }, {}, [13, true, false]], [{ level: 18 }, {}, [18, true, true]]]],
    ['memory, known at a third', { kind: 'memory', memory: 'guards', target: 12, hint }, [
      [{ memories: { guards: 3, knockouts: 99 } }, {}, [3, false, false]], [{ memories: { guards: 4 } }, {}, [4, true, false]], [{ memories: { guards: 12 } }, {}, [12, true, true]],
    ]],
    ['star', { kind: 'star', target: 4, hint }, [[{ star: 1 }, {}, [1, false, false]], [{ star: 2 }, {}, [2, true, false]], [{ star: 4 }, {}, [4, true, true]]]],
    ['rank of the signature only', { kind: 'rank', target: 3, hint }, [[{ elementSkillRank: 5, roleSkillRank: 5 }, {}, [1, false, false]], [{ signatureSkillRank: 2 }, {}, [2, true, false]], [{ signatureSkillRank: 3 }, {}, [3, true, true]]]],
    ['dust', { kind: 'dust', target: 60, hint }, [[{}, { balances: purse({ dust: 29 }) }, [29, false, false]], [{}, { balances: purse({ dust: 30 }) }, [30, true, false]], [{}, { balances: purse({ dust: 60 }) }, [60, true, true]]]],
    ['keepsake', { kind: 'keepsake', keepsake: 'bell', target: 1, hint }, [[{}, { balances: purse({ wick: 3 }) }, [0, false, false]], [{}, { balances: purse({ bell: 1 }) }, [1, true, true]]]],
    ['kinds of one element', { kind: 'kinds', element: 'lumen', target: 4, hint }, [
      [{}, { kin: [...lumen.slice(0, 1), ...named('Brinepup', 'Dewmote')] }, [1, false, false]], [{}, { kin: lumen.slice(0, 2) }, [2, true, false]], [{}, { kin: lumen }, [4, true, true]],
    ]],
    ['friend, any form of the family', { kind: 'friend', family: 'Mopewing', target: 1, hint }, [[{}, { kin: named('Mopewing'), owned: named('Lurelet') }, [0, false, false]], [{}, { owned: named('Lullamoth') }, [1, true, true]]]],
    ['island', { kind: 'island', island: 'kiln', target: 1, hint }, [[{}, { finished: (id) => id === 'vane' }, [0, false, false]], [{}, { finished: (id) => id === 'kiln' }, [1, true, true]]]],
    ['secrets', { kind: 'secrets', target: 2, hint }, [[{}, {}, [0, false, false]], [{}, { secrets: 1 }, [1, true, false]], [{}, { secrets: 2 }, [2, true, true]]]],
    ['tower', { kind: 'tower', target: 15, hint }, [[{}, { towerBest: 7 }, [7, false, false]], [{}, { towerBest: 8 }, [8, true, false]], [{}, { towerBest: 15 }, [15, true, true]]]],
  ])('%s', (_, need, cases) => {
    for (const [row, known, expected] of cases) expect(stepOf(need, row, known)).toEqual(expected);
  });
  it('is told to whoever met the form, except the name of a friend', () => {
    const met = { met: new Set([speciesNamed('Slagbuck').id]) };
    expect(stepOf({ kind: 'memory', memory: 'guards', target: 12, hint }, {}, met)).toEqual([0, true, false]);
    expect(stepOf({ kind: 'friend', family: 'Mopewing', target: 1, hint }, {}, met)).toEqual([0, false, false]);
  });
});

describe('what a player is told', () => {
  it('is a whisper and hints at first, and nothing that gives the form away', () => {
    const path = view(creature('Brinehelm', { level: 20 }), 'Buccanotter');
    expect(path).toMatchObject({ species: null, changes: null, ready: false });
    expect(path.whisper.length).toBeGreaterThan(20);
    for (const need of path.needs) expect(need).toMatchObject({ known: false, met: false, progress: 0, target: 0, cost: null });
    expect(JSON.stringify(path.needs)).not.toMatch(/Buccanotter|Bell Shard|36|25/);
    expect(path.trial).toMatchObject({ opensWith: 'Reach level 31', tries: 0, passed: false });
  });
  it('is the exact need once it is known, and no more progress than asked', () => {
    const path = view(creature('Brinehelm', { level: 32, memories: { knockouts: 40 } }), 'Buccanotter', deeds({ balances: purse({ bell: 2 }) }));
    expect(path.needs).toEqual([
      { kind: 'level', text: 'Reach level 36', known: true, met: false, progress: 32, target: 36, cost: null },
      { kind: 'keepsake', text: '1 Bell Shard', known: true, met: true, progress: 1, target: 1, cost: 'bell' },
      { kind: 'memory', text: 'Knock out 25 foes', known: true, met: true, progress: 25, target: 25, cost: null },
      { kind: 'bond', text: 'Become Friendly with it', known: true, met: false, progress: 0, target: 2, cost: null },
      { kind: 'trial', text: 'Pass its trial, with the vow kept', known: true, met: false, progress: 0, target: 1, cost: null },
      { kind: 'amber', text: '1 Deep Amber', known: true, met: false, progress: 0, target: 1, cost: 'amber' },
      { kind: 'echoes', text: '3 echoes of its family', known: true, met: false, progress: 0, target: 3, cost: 'echoes' },
    ]);
    expect([path.species, path.changes]).toEqual([null, null]);
  });
  it('is the form with its changes when the path is ready, or when it was met', () => {
    const row = creature('Brinehelm', { level: 36, star: 2, affinity: 5000, memories: { knockouts: 25 }, trials: { [speciesNamed('Buccanotter').id]: { tries: 1, passed: true } } });
    const ready = view(row, 'Buccanotter', deeds({ balances: purse({ bell: 1, amber: 1 }), marks: () => ({ echoes: 3, earned: 3 }) }));
    expect(ready).toMatchObject({ ready: true, species: { name: 'Buccanotter' }, changes: { role: 'Combat' } });
    const met = view(creature('Brinehelm'), 'Buccanotter', deeds({ met: new Set([speciesNamed('Buccanotter').id]) }));
    expect(met).toMatchObject({ ready: false, species: { name: 'Buccanotter' } });
    expect(met.needs.every(({ known, target }) => known && target > 0)).toBe(true);
  });
  it('is nothing for a last form', () => expect(evolutionViews(creature('Maelshield', { level: 90 }), deeds())).toEqual([]));
});

it('spends every cost of a path and nothing else', () => {
  const price = (from: string, to: string) => priceOf(stepsOf(pathsOf(speciesNamed(from).id).find((path) => path.to.name === to)!, creature(from), deeds()));
  expect(price('Slagbuck', 'Forgehorn')).toEqual({ glass: -1, amber: -1 });
  expect(price('Yaklet', 'Shiveryak')).toEqual({});
});
