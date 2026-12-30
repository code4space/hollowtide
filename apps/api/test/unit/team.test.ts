import { describe, expect, it } from 'vitest';
import { teamView } from '../../src/modules/roster/team.js';
import { fighter } from './combat-kit.js';

const team = (...names: string[]) => teamView(names.map((name) => ({ ...fighter(name), creatureId: name })));
const told = ({ bonds }: ReturnType<typeof teamView>) => bonds.map(({ kind, name, from, to }) => [kind, name, from.join('+'), to.join('+')]);

describe('a team before the fight', () => {
  it('knows who sets off what the others leave', () => {
    expect(told(team('Toadstork', 'Cinderkid'))).toContainEqual(['reaction', 'Flashpoint', 'Toadstork', 'Cinderkid']);
  });
  it('names the ability or trait that makes use of a status', () => {
    expect(told(team('Toadstork', 'Nudibaron'))).toContainEqual(['gain', 'Warning Colours', expect.stringContaining('Toadstork'), 'Nudibaron']);
  });
  it('sees what an ability only does later, and what a trait leaves', () => {
    expect(told(team('Finalizard', 'Vixtinguish'))).toContainEqual(['gain', 'Snuff Out', expect.stringContaining('Finalizard'), 'Vixtinguish']);
    expect(team('Vixtinguish').gap).toMatchObject({ status: 'burn', from: 'Vixtinguish' });
  });
  it('knows the element that is missing, and is quiet when nothing is', () => {
    expect(team('Toadstork').gap).toMatchObject({ reaction: 'Flashpoint', status: 'poison', element: 'ember', from: 'Toadstork' });
    expect(team('Toadstork', 'Cinderkid').gap?.reaction).not.toBe('Flashpoint');
  });
  it('tells the bonuses the battle will use', () => {
    expect(team('Toadstork', 'Nudibaron', 'Apothecat').bonuses.some((label) => label.startsWith('Set Up'))).toBe(true);
    expect(team('Halcyora').bonuses).toEqual([]);
  });
});
