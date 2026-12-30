import { describe, expect, it } from 'vitest';
import type { LineupsView, LineupView, StrategyId } from '@hollowtide/contracts';
import { crewOf, STAGES } from '../../scripts/strategies/crews.js';
import { GROUNDS } from '../../scripts/strategies/grounds.js';
import { FIRST_COMMANDS } from '../../src/content/captain.js';
import { SPECIES, speciesNamed } from '../../src/content/species.js';
import { giftsOf } from '../../src/content/talents.js';
import { STRATEGIES } from '../../src/content/strategies.js';
import type { CreatureRow } from '../../src/db/schema.js';
import { sensibleHand } from '../../src/engine/hand.js';
import { battleSetup } from '../../src/modules/roster/creature.js';
import type { Deeds } from '../../src/modules/roster/evolution.js';
import { gather } from '../../src/modules/roster/lineups/choose.js';
import { rehearse, seedOf, type DryRun } from '../../src/modules/roster/lineups/dry-run.js';
import { axesFor } from '../../src/modules/roster/lineups/scale.js';
import { AXES } from '../../src/modules/roster/lineups/shape.js';
import { lineupsFor, type Question } from '../../src/modules/roster/lineups/view.js';
import { scouted, type Foes } from '../../src/modules/roster/scout.js';

const row = (name: string, over: Partial<CreatureRow> = {}) => ({
  id: over.id ?? name, speciesId: speciesNamed(name).id, level: 20, star: 1, temperament: 'even', affinity: 0, roleSkillRank: 1, elementSkillRank: 1, signatureSkillRank: 1, memories: {}, care: {}, trials: {}, ...over,
}) as CreatureRow;
const crew = (...names: string[]) => names.map((name) => scouted(row(name)));

const MIDDLE = crew(
  'Brinehelm', 'Cairnox', 'Kilnadillo', 'Mangrave', 'Thunderjack', 'Slagbuck', 'Toadstork', 'Nudibrute', 'Kitelet', 'Stoatiletto', 'Hollowulf', 'Fizzard',
  'Thimbloom', 'Kettlewren', 'Filabee', 'Cumulamb', 'Tonicat', 'Dolemoth', 'Lullamoth', 'Lampincer', 'Tumbleslate', 'Trumpetal', 'Halcyora', 'Auroray',
);
const teamOf = (...names: string[]) => names.map((name) => MIDDLE.find(({ id }) => id === name)!);

const EVERYBODY = new Set(SPECIES.map(({ id }) => id));
const deedsOf = (met: ReadonlySet<number>): Deeds => ({
  kin: [], owned: [], met, towerBest: 0, secrets: 0, finished: () => false, knowledge: () => 0, found: () => false, balances: { dust: 0, bell: 0, glass: 0, feather: 0 }, marks: () => ({ echoes: 0 }), away: new Map(),
}) as unknown as Deeds;
const ask = (roster: Question['roster'], over: Partial<Question> = {}) =>
  lineupsFor({ roster, free: roster, foes: [], deeds: deedsOf(EVERYBODY), commands: FIRST_COMMANDS, isEven: false, ...over });
const by = ({ lineups }: Pick<LineupsView, 'lineups'>, id: StrategyId) => lineups.find(({ strategy }) => strategy === id)!;
const membersOf = ({ members }: LineupView) => members.map(({ creatureId }) => creatureId);
const trioOf = (view: LineupView) => membersOf(view).sort().join();
const talentsOf = (name: string) => giftsOf(speciesNamed(name)).talents;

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

describe('eight ways to win', () => {
  const view = ask(MIDDLE);
  it('are eight different teams of three different kinds', () => {
    expect(view.lineups.map(({ strategy }) => strategy)).toEqual(STRATEGIES.map(({ id }) => id));
    expect(new Set(view.lineups.map(trioOf)).size).toBe(8);
    for (const lineup of view.lineups) expect(new Set(membersOf(lineup)).size).toBe(3);
  });
  it('are not carried by the same few', () => {
    const uses = Map.groupBy(view.lineups.flatMap(membersOf), (id) => id);
    expect(uses.size).toBeGreaterThanOrEqual(10);
  });
  it('are built of members who can do the job', () => {
    for (const lineup of view.lineups) expect(lineup.lacks, lineup.name).toBeNull();
    expect(new Set(membersOf(by(view, 'balanced')).map((name) => speciesNamed(name).role)).size).toBe(3);
    expect(membersOf(by(view, 'sustain')).some((name) => talentsOf(name).includes('heals'))).toBe(true);
    expect(by(view, 'weather').synergies.some(({ kind, who }) => kind === 'weather' && who.includes(membersOf(by(view, 'weather'))[0]!))).toBe(true);
    expect(by(view, 'combo').synergies.some(({ kind, who }) => (kind === 'reaction' || kind === 'gain') && who.length === 2)).toBe(true);
  });
  it('look different, each strongest where it should be', () => {
    const mean = (axis: (typeof AXES)[number]) => view.lineups.reduce((sum, { axes }) => sum + axes[axis], 0) / view.lineups.length;
    for (const [id, axis] of [['burst', 'burst'], ['sustain', 'staying'], ['control', 'control'], ['ultimate', 'momentum']] as const) expect(by(view, id).axes[axis], id).toBeGreaterThan(mean(axis) + 10);
  });
  it('never use a command nobody has learned', () => {
    for (const { commands } of view.lineups) for (const { id } of commands) expect(FIRST_COMMANDS).toContain(id);
  });
  it('leave out whoever is busy, but say that it could help', () => {
    const [healers, others] = [MIDDLE.filter(({ talents }) => talents.includes('heals')), MIDDLE.filter(({ talents }) => !talents.includes('heals'))];
    const without = ask(MIDDLE, { free: others });
    for (const lineup of without.lineups) for (const id of [...membersOf(lineup), ...lineup.upgrades.map(({ joins }) => joins.id)]) expect(healers.map((each) => each.id)).not.toContain(id);
  });
});

describe('what is missing', () => {
  const bare = crew('Thunderjack', 'Slagbuck', 'Fizzard', 'Stoatiletto');
  it('is told for a crew without a healer, with somebody who could', () => {
    const haul = by(ask(bare), 'sustain');
    expect(haul.lacks).toMatch(/^Nobody here can keep the others up\. .+/);
    expect(haul.plan).toContain(STRATEGIES.find(({ id }) => id === 'sustain')!.without.step);
  });
  it('never names a stranger', () => {
    const strangers = SPECIES.filter(({ id }) => !bare.some(({ setup }) => setup.speciesId === id)).map(({ name }) => name);
    const told = JSON.stringify(ask(bare, { deeds: deedsOf(new Set()) }));
    expect(strangers.filter((name) => told.includes(name))).toEqual([]);
  });
  it('names a friend who only needs to grow', () => {
    const { lineups } = ask([...bare, scouted(row('Thimbloom', { level: 3 }))]);
    const told = lineups.flatMap(({ upgrades }) => upgrades).filter(({ joins }) => joins.id === 'Thimbloom');
    expect(told.length).toBeGreaterThan(0);
    for (const { when, needs } of told) { expect(when).toBe('grow'); expect(needs).toMatch(/^Reach level 17 \(now 3\)/); }
  });
  it('asks nobody to grow where all are equal', () => {
    const roster = MIDDLE.map((each) => scouted(each.row, 'even'));
    expect(ask(roster, { isEven: true }).lineups.flatMap(({ upgrades }) => upgrades).filter(({ when }) => when === 'grow')).toEqual([]);
  });
  it('is said to the very first crews', () => {
    expect(ask([])).toEqual({ lineups: [], picks: [] });
    for (const names of [['Thimbloom'], ['Thimbloom', 'Slagbuck']]) {
      const { lineups } = ask(crew(...names));
      expect(lineups).toHaveLength(8);
      for (const { lacks, plan, members } of lineups) expect([members.length, plan.length, Boolean(lacks)]).toEqual([names.length, 3, true]);
    }
    expect(ask(crew('Thimbloom', 'Slagbuck', 'Brinehelm')).lineups.every(({ members }) => members.length === 3)).toBe(true);
  });
});

describe('against somebody', () => {
  const foes: Foes = [['ember'], ['stone', 'ember']];
  it('is judged from 0 to 100, and never without foes', () => {
    expect(ask(MIDDLE).lineups.every(({ against }) => against === null)).toBe(true);
    for (const { against } of ask(MIDDLE, { foes }).lineups) expect(against!.score >= 0 && against!.score <= 100).toBe(true);
  });
  it('counts how far ahead they are', () => {
    const scores = [10, 20, 34].map((level) => by(ask(MIDDLE, { foes, level }), 'balanced').against!.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(scores[0]! - scores[2]!).toBeGreaterThan(30);
  });
  it('picks different ones with a reason, and nobody who lacks the heart of it', () => {
    for (const asked of [[], foes, [['frost']]] as Foes[]) {
      const view = ask(MIDDLE, { foes: asked });
      expect(view.picks).toHaveLength(3);
      expect(new Set(view.picks.map(({ strategy }) => strategy)).size).toBe(3);
      for (const { strategy, why } of view.picks) { expect(by(view, strategy).lacks).toBeNull(); expect(why.length).toBeGreaterThan(10); }
    }
  });
  it('does not send the watch of one against many', () => {
    expect(ask(MIDDLE, { foes }).picks.slice(0, 2).map(({ strategy }) => strategy)).not.toContain('slayer');
  });
});

const textsOf = ({ plan, members, synergies, strengths, weaknesses, counters, commands, against, upgrades, lacks }: LineupView) => [
  ...plan, ...members.map(({ why }) => why), ...synergies.map(({ text }) => text), ...strengths, ...weaknesses, ...counters, ...commands.map(({ why }) => why),
  ...(against ? [against.text] : []), ...upgrades.map(({ why }) => why), ...(lacks ? [lacks] : []),
];
describe('the words', () => {
  const crews = STAGES.flatMap((stage) => [1, 2, 3].map((seed) => crewOf(stage, seed).map((each) => scouted(each))));
  const views = [...crews, MIDDLE, crew('Thimbloom'), crew('Slagbuck', 'Fizzard')].flatMap((roster) => [ask(roster), ask(roster, { foes: [['ember'], ['tide']], level: 30, deeds: deedsOf(new Set()) })]);
  it('are whole sentences without holes', () => {
    for (const { lineups, picks } of views) for (const text of [...lineups.flatMap(textsOf), ...picks.map(({ why }) => why)]) {
      expect(text).toMatch(/^[A-Z0-9].*[.?!]$/s);
      expect(text).not.toMatch(/\b(undefined|null|NaN)\b|[{}\u2014]|\.\.|  | \./);
      expect(text).not.toMatch(/\b(\w+) \1\b/i);
    }
  });
  it('never say the same thing twice about one team', () => {
    for (const { lineups } of views) for (const lineup of lineups) for (const list of [lineup.members.map(({ why }) => why), lineup.strengths, lineup.weaknesses, lineup.counters, lineup.synergies.map(({ name }) => name)]) {
      expect(new Set(list).size, lineup.name).toBe(list.length);
    }
  });
  it('say what somebody needs, whenever it still has to grow', () => {
    for (const { upgrades } of views.flatMap(({ lineups }) => lineups)) for (const { when, needs } of upgrades) expect(Boolean(needs)).toBe(when === 'grow');
  });
});

describe('a big crew', () => {
  it('is read quickly', () => {
    const roster = [1, 2, 3].flatMap((seed) => crewOf({ ...STAGES[2]!, kinds: 70 }, seed)).map((each) => scouted(each));
    expect(roster.length).toBeGreaterThan(200);
    ask(roster);
    const times = [1, 2, 3].map(() => { const start = performance.now(); ask(roster); return performance.now() - start; });
    // Far above what it takes, for slow machines
    expect(Math.min(...times)).toBeLessThan(500);
  });
});

describe('a dry run', () => {
  const run = (names: string[], over: Partial<DryRun> = {}): DryRun => ({ team: names.map((name) => battleSetup(row(name))), foes: [['ember'], ['tide']], commands: FIRST_COMMANDS, ...over });
  const patient = { budget: Infinity };
  it('gives the same answer to the same question', async () => {
    const asked = run(['Brinehelm', 'Thunderjack', 'Thimbloom']);
    const [first, second] = [await rehearse(asked, patient), await rehearse(asked, patient)];
    expect(second).toEqual(first);
    expect(first.fights).toBe(12);
    expect(first.falls.map(({ name }) => name)).toEqual(['Brinehelm', 'Thunderjack', 'Thimbloom']);
    for (const { share } of first.falls) expect(share >= 0 && share <= 1).toBe(true);
    expect(seedOf(run(['Brinehelm', 'Thunderjack', 'Kitelet']))).not.toBe(seedOf(asked));
  });
  it('is honest about foes who are far ahead', async () => {
    const team = ['Brinehelm', 'Thunderjack', 'Thimbloom'];
    const [easy, hard] = [await rehearse(run(team, { level: 12 }), patient), await rehearse(run(team, { level: 45 }), patient)];
    expect(easy.won).toBeGreaterThan(hard.won);
    expect([hard.won, hard.rounds]).toEqual([0, null]);
    expect(hard.text).toContain('none');
  });
  it('meets one big thing, a mix, and whoever comes along', async () => {
    for (const foes of [[['frost']], [['frost'], ['gale', 'spark']], []] as Foes[]) {
      const { text, advice, fights } = await rehearse(run(['Kettlewren', 'Slagbuck', 'Kitelet'], { foes }), patient);
      expect(fights).toBe(12);
      for (const each of [text, ...(advice ? [advice] : [])]) expect(each).toMatch(/^[A-Z].*\.$/);
    }
  });
  it('stops in time, and leaves the helm to whoever is given', async () => {
    const asked = run(['Brinehelm', 'Thunderjack', 'Thimbloom']);
    let turns = 0;
    const short = await rehearse(asked, { budget: 0, pilot: (state, unit, stance) => { turns += 1; return sensibleHand(state, unit, stance); } });
    expect(short.fights).toBe(4);
    expect(turns).toBeGreaterThan(2);
  });
  it('lets others have a turn between the fights', async () => {
    let breaths = 0;
    const timer = setInterval(() => { breaths += 1; }, 1);
    await rehearse(run(['Brinehelm', 'Thunderjack', 'Thimbloom']), patient);
    clearInterval(timer);
    expect(breaths).toBeGreaterThan(5);
  });
});

describe('the proof', () => {
  it('sends the same foes to every team, however weak its members are', () => {
    const [strong, weak] = [20, 3].map((level) => ['Brinehelm', 'Thunderjack', 'Thimbloom'].map((name) => battleSetup(row(name, { level }))));
    for (const { name, build } of GROUNDS.filter((ground) => ground.name !== 'High Stakes')) expect(build({ rng: 7 }, weak!, 20).foes, name).toEqual(build({ rng: 7 }, strong!, 20).foes);
  });
});
