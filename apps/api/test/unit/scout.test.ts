import { describe, expect, it } from 'vitest';
import type { Element, ScoutRule } from '@hollowtide/contracts';
import { duelSetup } from '../../src/content/duels.js';
import { SPECIES, speciesNamed } from '../../src/content/species.js';
import { answersTo, giftsOf, TALENT_IDS } from '../../src/content/talents.js';
import type { CreatureRow } from '../../src/db/schema.js';
import { powerRating } from '../../src/engine/stats.js';
import { fittingIds, isStrong, preview, reportOf, scouted, scoutLooks, suggestTeam, whoSets, type Foes } from '../../src/modules/roster/scout.js';

const row = (name: string, over: Partial<CreatureRow> = {}) => ({
  id: over.id ?? name, speciesId: speciesNamed(name).id, level: 20, star: 1, temperament: 'even', affinity: 0, roleSkillRank: 1, elementSkillRank: 1, signatureSkillRank: 1, memories: {}, ...over,
}) as CreatureRow;
const crew = (names: string[], rule?: ScoutRule) => names.map((name) => scouted(row(name), rule));
const report = (names: string[], foes: Foes = []) => reportOf(crew(names), foes);
function look(name: string, team: string[], { foes = [], others = [], rule }: { foes?: Foes; others?: string[]; rule?: ScoutRule } = {}) {
  const roster = crew([...new Set([...team, name, ...others])], rule);
  const at = (each: string) => roster.find(({ id }) => id === each)!;
  return scoutLooks([at(name)], { team: team.map(at), roster, foes, rule })[0]!;
}
const names = (shifts: { name: string }[]) => shifts.map(({ name }) => name);

describe('what somebody can do', () => {
  it('is told for everyone, in one sentence without a dash', () => {
    for (const species of SPECIES) {
      const { gist, talents } = giftsOf(species);
      expect(gist, species.name).toMatch(/^(Stands in front|Strikes hard|Keeps the team going)[:.].{8,}\.$/);
      expect(gist).not.toMatch(/\u2014|\.\./);
      expect(new Set(talents).size).toBe(talents.length);
    }
  });
  it('knows of every talent at least one who has it', () => {
    const had = new Set(SPECIES.flatMap((species) => giftsOf(species).talents));
    expect(TALENT_IDS.filter((id) => !had.has(id))).toEqual([]);
  });
  it('is found by the words a player would use', () => {
    const found = (search: string) => SPECIES.filter((species) => answersTo(species, search)).map(({ name }) => name);
    expect(found('heals')).toContain('Thimbloom');
    expect(found('breaks guard')).toContain('Cairnlet');
    expect(found('taunt')).toContain('Brinepup');
    expect(found('burn')).toContain('Cinderkid');
    expect(found('burn')).not.toContain('Thimbloom');
    expect(found('spring tide')).toContain('Medusong');
    expect(found('br')).toEqual([]);
  });
});

describe('a team before the fight', () => {
  it('only worries once it is complete', () => {
    expect(report(['Cinderkid', 'Quarrat']).worries).toEqual([]);
    expect(names(report(['Cinderkid', 'Quarrat', 'Hopfuse']).worries)).toEqual(expect.arrayContaining(['No Tanker', 'No Support', 'Nobody here can heal']));
  });
  it('knows which foes it hits on a weak spot, and with whom', () => {
    const { covers } = report(['Cinderkid', 'Thimbloom'], [['frost'], ['lumen']]);
    expect(covers).toEqual([{ foe: ['frost'], weakTo: ['ember', 'lumen'], by: ['Cinderkid'] }, { foe: ['lumen'], weakTo: ['stone', 'gloom'], by: [] }]);
    expect(report(['Cinderkid']).covers).toHaveLength(10);
  });
  it('says so when the coming foe is far above it, however small the team', () => {
    const roster = crew(['Cinderkid', 'Quarrat', 'Cairnlet']);
    const worries = (size: number, level?: number) => preview(roster.slice(0, size), [], { level, roster }).worries;
    expect(worries(1, 33)[0]).toMatchObject({ id: 'outmatched', name: 'Level 33 waits there', text: expect.stringContaining('about level 20') });
    expect(worries(3, 33)[0]!.id).toBe('outmatched');
    expect(worries(3, 24).map(({ id }) => id)).not.toContain('outmatched');
    expect(worries(3).map(({ id }) => id)).not.toContain('outmatched');
  });
  it('only offers to look for somebody who is there', () => {
    const team = crew(['Cinderkid', 'Quarrat', 'Hopfuse']);
    const seen = (others: string[]) => preview(team, [], { roster: [...team, ...crew(others)] }).worries;
    expect(seen([]).find(({ id }) => id === 'noHealer')).toMatchObject({ seek: null, text: 'Nobody you have met can, so far.' });
    expect(seen([]).map(({ id }) => id)).not.toContain('noSupport');
    expect(seen(['Thimbloom']).find(({ id }) => id === 'noHealer')).toMatchObject({ seek: { talent: 'heals' } });
    expect(seen(['Thimbloom']).map(({ id }) => id)).toContain('noSupport');
  });
  it('warns of a weakness that is coming', () => {
    const team = ['Cinderkid', 'Slagbuck', 'Thimbloom'];
    expect(names(report(team, [['tide']]).worries)).toContain('Tide is coming');
    expect(names(report(team).worries)).not.toContain('Tide is coming');
  });
});

describe('what somebody would change', () => {
  const team = ['Brinepup', 'Cinderkid', 'Thimbloom'];
  it('weighs every place of a full team and names the best', () => {
    const { swaps, best, fits } = look('Blazehart', team);
    expect(swaps.map(({ leaves }) => leaves?.name)).toEqual(team);
    expect(swaps[best!]!.leaves?.name).toBe('Cinderkid');
    expect(swaps[0]!.losses.map(({ name }) => name)).toContain('No Tanker');
    expect(swaps[0]!.why).toContain('But then: no Tanker');
    expect(typeof fits).toBe('boolean');
  });
  it('speaks of the foes it helps against in plain words', () => {
    const { swaps } = look('Erminence', ['Anglurk', 'Tumbleslate', 'Cupidkodok'], { foes: [['tide'], ['gloom']] });
    expect(swaps[1]!.why).toMatch(/^Brings hard hits on tide, costs hard hits on gloom/);
  });
  it('takes the free place, or the one of its like', () => {
    expect(look('Blazehart', team.slice(0, 2)).swaps).toMatchObject([{ place: 2, leaves: null }]);
    const roster = [...crew(team), scouted(row('Cinderkid', { id: 'twin' }))];
    const [twin] = scoutLooks([roster[3]!], { team: roster.slice(0, 3), roster, foes: [] });
    expect(twin!.swaps).toMatchObject([{ place: 1, leaves: { name: 'Cinderkid' } }]);
  });
  it('tells what a member takes along when it goes', () => {
    const { swaps, best } = look('Thimbloom', team);
    expect(best).toBeNull();
    expect(swaps).toHaveLength(1);
    expect(names(swaps[0]!.losses)).toEqual(expect.arrayContaining(['No Support', 'Nobody here can heal', 'Full Crew']));
  });
  it('never names somebody as its own partner', () => {
    expect(whoSets(['Nyumbra'], ['Nyumbra', 'Cupidkodok'])).toBe('Nyumbra with Cupidkodok.');
    expect(whoSets(['Nyumbra'], ['Nyumbra'])).toBe('Nyumbra does it alone.');
    expect(whoSets(['Nyumbra', 'Fizzard'], ['Fizzard'])).toBe('Nyumbra and Fizzard.');
    expect(whoSets(['Nyumbra'], [])).toBe('Nyumbra.');
  });

  it('is the same team that the numbers belong to', () => {
    const { swaps } = look('Blazehart', team);
    const sum = (members: string[]) => crew(members).reduce((all, { power }) => all + power, 0);
    expect(swaps[1]!.power).toBe(sum(['Brinepup', 'Blazehart', 'Thimbloom']) - sum(team));
  });
  it('names who completes a reaction, the team first', () => {
    const { links } = look('Toadstork', ['Cinderkid', 'Brinepup'], { others: ['Slagbuck'] });
    expect(links.find(({ name }) => name === 'Flashpoint')).toMatchObject({ kind: 'reaction', team: ['Cinderkid'], roster: ['Slagbuck'], more: 0, alone: false });
  });
  it('compares with the best of its own at the same level', () => {
    const { numbers } = look('Cinderkid', ['Brinepup']);
    for (const stat of ['hp', 'atk', 'def', 'spd'] as const) expect(numbers.best[stat]).toBeGreaterThanOrEqual(numbers.stats[stat]);
  });
  it('counts what counts in a duel', () => {
    const { numbers } = look('Cinderkid', ['Brinepup'], { rule: 'even' });
    const { stats } = duelSetup(speciesNamed('Cinderkid'));
    expect(numbers).toMatchObject({ level: 50, stats, power: powerRating(stats) });
  });
});

describe('advice', () => {
  const roster = crew(SPECIES.slice(0, 40).map(({ name }) => name));
  it('suggests three different ones, one of each role', () => {
    const { creatureIds, text } = suggestTeam({ roster, foes: [] });
    expect(new Set(creatureIds.map((name) => speciesNamed(name).role)).size).toBe(3);
    expect(text).toMatch(/^One of each role/);
  });
  it('leans towards those who hurt the coming foes', () => {
    const foes: Element[][] = [['frost']];
    const strong = (ids: string[]) => ids.filter((id) => isStrong(roster.find((each) => each.id === id)!, foes)).length;
    expect(strong(suggestTeam({ roster, foes }).creatureIds)).toBeGreaterThan(0);
  });
  it('makes do with few, and with nobody', () => {
    expect(suggestTeam({ roster: crew(['Cinderkid', 'Slagbuck']), foes: [] }).creatureIds).toHaveLength(2);
    expect(suggestTeam({ roster: [], foes: [] }).creatureIds).toEqual([]);
  });
  it('finds who fits, never somebody of the team', () => {
    const team = roster.slice(0, 3);
    const fitting = fittingIds({ team, roster, foes: [] });
    expect(fitting.size).toBeGreaterThan(0);
    expect(team.some(({ id }) => fitting.has(id))).toBe(false);
  });
});
