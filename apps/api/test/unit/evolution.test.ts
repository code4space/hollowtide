import { describe, expect, it } from 'vitest';
import type { Balances } from '@hollowtide/contracts';
import { KEEPSAKE_IDS } from '../../src/content/economy.js';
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
      if (to.source === 'branch') expect(needs.some(({ kind }) => kind === 'keepsake'), to.name).toBe(true);
    }
    expect(new Set(EVOLUTIONS.flatMap(({ needs }) => needs.flatMap((need) => (need.kind === 'keepsake' ? [need.keepsake] : [])))).size).toBe(KEEPSAKE_IDS.length);
  });
});

describe('the newer paths', () => {
  const needsOf = (to: string) => EVOLUTIONS.find((path) => path.to.name === to)!.needs.map(({ hint: _, ...need }) => need);
  it('ask what each story says', () => {
    expect(needsOf('Buoyant')).toContainEqual({ kind: 'find', find: 'missingU', target: 1 });
    expect(needsOf('Nyumbra')).toContainEqual({ kind: 'fed', taste: 'bitter', target: 6 });
    expect(needsOf('Nyamelody')).toContainEqual({ kind: 'fed', taste: 'sweet', target: 6 });
    for (const to of ['Vixtinguish', 'Elephanfare', 'Krakenopy', 'Finalizard', 'Floemperor', 'Loominous']) expect(needsOf(to), to).toHaveLength(2);
  });
  it('part by what it was fed', () => {
    const fed = (sweet: number, bitter: number) => creature('Nyaminyut', { level: 24, care: { fed: { sweet, bitter } } });
    const ready = (row: CreatureRow) => evolutionViews(row, deeds({ balances: purse({ bell: 1 }) })).filter((path) => path.ready).map(({ species }) => species!.name);
    expect([ready(fed(6, 5)), ready(fed(5, 6)), ready(fed(5, 5)), ready(fed(6, 6))]).toEqual([['Nyamelody'], ['Nyumbra'], [], ['Nyumbra', 'Nyamelody']]);
  });
});

const hint = 'A riddle.';
const pathWith = (need: EvolutionNeed): EvolutionPath => ({ from: speciesNamed('Cinderkid'), to: speciesNamed('Slagbuck'), whisper: '', needs: [need] });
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
    expect(JSON.stringify(path)).not.toMatch(/Buccanotter|Bell Shard|32|25/);
  });
  it('is the exact need once it is known, and no more progress than asked', () => {
    const path = view(creature('Brinehelm', { level: 28, memories: { knockouts: 40 } }), 'Buccanotter', deeds({ balances: purse({ bell: 2 }) }));
    expect(path.needs).toEqual([
      { kind: 'level', text: 'Reach level 32', known: true, met: false, progress: 28, target: 32, cost: null },
      { kind: 'keepsake', text: '1 Bell Shard', known: true, met: true, progress: 1, target: 1, cost: 'bell' },
      { kind: 'memory', text: 'Knock out 25 foes', known: true, met: true, progress: 25, target: 25, cost: null },
    ]);
    expect([path.species, path.changes]).toEqual([null, null]);
  });
  it('is the form with its changes when the path is ready, or when it was met', () => {
    const row = creature('Brinehelm', { level: 32, star: 2, memories: { knockouts: 25 } });
    const ready = view(row, 'Buccanotter', deeds({ balances: purse({ bell: 1 }) }));
    expect(ready).toMatchObject({ ready: true, species: { name: 'Buccanotter' }, changes: { role: 'Combat' } });
    const met = view(creature('Brinehelm'), 'Buccanotter', deeds({ met: new Set([speciesNamed('Buccanotter').id]) }));
    expect(met).toMatchObject({ ready: false, species: { name: 'Buccanotter' } });
    expect(met.needs.every(({ known, target }) => known && target > 0)).toBe(true);
  });
  it('is nothing for a last form', () => expect(evolutionViews(creature('Maelshield', { level: 90 }), deeds())).toEqual([]));
});

it('spends every cost of a path and nothing else', () => {
  const price = (from: string, to: string) => priceOf(stepsOf(pathsOf(speciesNamed(from).id).find((path) => path.to.name === to)!, creature(from), deeds()));
  expect(price('Slagbuck', 'Forgehorn')).toEqual({ dust: -100, glass: -1 });
  expect(price('Yaklet', 'Shiveryak')).toEqual({});
});
