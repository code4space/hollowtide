import { describe, expect, it } from 'vitest';
import { speciesNamed } from '../../src/content/species.js';
import type { CreatureRow } from '../../src/db/schema.js';
import { gather } from '../../src/modules/roster/lineups/choose.js';
import { axesFor } from '../../src/modules/roster/lineups/scale.js';
import { AXES } from '../../src/modules/roster/lineups/shape.js';
import { scouted } from '../../src/modules/roster/scout.js';

const row = (name: string, over: Partial<CreatureRow> = {}) => ({
  id: over.id ?? name, speciesId: speciesNamed(name).id, level: 20, star: 1, temperament: 'even', affinity: 0, roleSkillRank: 1, elementSkillRank: 1, signatureSkillRank: 1, memories: {}, ...over,
}) as CreatureRow;
const crew = (...names: string[]) => names.map((name) => scouted(row(name)));

const MIDDLE = crew(
  'Brinehelm', 'Cairnox', 'Kilnadillo', 'Mangrave', 'Thunderjack', 'Slagbuck', 'Toadstork', 'Nudibrute', 'Kitelet', 'Stoatiletto', 'Hollowulf', 'Fizzard',
  'Thimbloom', 'Kettlewren', 'Filabee', 'Cumulamb', 'Tonicat', 'Dolemoth', 'Lullamoth', 'Lampincer', 'Tumbleslate', 'Trumpetal', 'Halcyora', 'Auroray',
);
const teamOf = (...names: string[]) => names.map((name) => MIDDLE.find(({ id }) => id === name)!);

describe('the shape of a team', () => {
  it('lies between nothing and the best this crew could do', () => {
    const axes = axesFor(teamOf('Brinehelm', 'Thunderjack', 'Thimbloom'), MIDDLE)!;
    expect(Object.keys(axes).sort()).toEqual([...AXES].sort());
    for (const value of Object.values(axes)) expect(Number.isInteger(value) && value >= 0 && value <= 100).toBe(true);
  });
  it('is missing without a team', () => {
    expect(axesFor([], MIDDLE)).toBeUndefined();
  });
  it('is the same for a lineup, whatever the foes', () => {
    const { shapes, scale } = gather(MIDDLE, [['ember'], ['tide', 'frost']]);
    for (const shape of shapes.slice(0, 40)) expect(scale.of(shape.axes)).toEqual(axesFor(shape.team.map(({ scouted: member }) => member), MIDDLE));
  });
  it('tells apart those who strike first and those who stay', () => {
    const [quick, steady] = [axesFor(teamOf('Thunderjack', 'Kitelet', 'Fizzard'), MIDDLE)!, axesFor(teamOf('Brinehelm', 'Thimbloom', 'Cairnox'), MIDDLE)!];
    expect(quick.burst).toBeGreaterThan(steady.burst + 40);
    expect(steady.staying).toBeGreaterThan(quick.staying + 40);
  });
});
