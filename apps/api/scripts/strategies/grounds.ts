import type { CommandId, Depth, Element, Role, SleeperId, Tier, WeatherId } from '@hollowtide/contracts';
import { FIRST_COMMANDS, RIVAL_COMMANDS } from '../../src/content/captain.js';
import { ISLANDS } from '../../src/content/islands.js';
import { getSleeper } from '../../src/content/sleepers.js';
import { WILD_SPECIES } from '../../src/content/species.js';
import type { BossRuleId } from '../../src/content/bosses.js';
import { applyAction, createBattle } from '../../src/engine/battle.js';
import { buildEnemies, buildFight, buildSleeper } from '../../src/engine/enemies.js';
import { pick, type RngHolder } from '../../src/engine/rng.js';
import { activeUnit, alive } from '../../src/engine/rules.js';
import { unitSetup } from '../../src/engine/setup.js';
import { creatureStats } from '../../src/engine/stats.js';
import type { BattleState, Grade, UnitSetup } from '../../src/engine/types.js';
import type { Policy } from '../policies.js';

export interface Company { foes: UnitSetup[]; grade: Grade; boss?: BossRuleId; weather?: WeatherId; sleeper?: { id: SleeperId; depth: Depth }; commands?: CommandId[] }
// The same foes for every team of a crew, or bringing somebody weak would pay
export interface Ground { name: string; build: (rng: RngHolder, team: UnitSetup[], level: number) => Company }

const tiersAt = (level: number): [Tier, Tier] => (level < 14 ? [2, 4] : level < 40 ? [3, 6] : [4, 7]);
const rankAt = (level: number) => (level < 14 ? 1 : level < 40 ? 2 : 4);

const mix = (...elements: Element[]): Ground => ({
  name: elements.join(' and '),
  build: (rng, team, level) => {
    const slot = { elements, tiers: tiersAt(level) };
    return { grade: 'elite', foes: buildFight(rng, { grade: 'elite', level, strength: 1, guard: 3, skillRank: rankAt(level), foes: [slot, slot, slot] }, team) };
  },
});
// All of one trade, with as much more health as it says
const trade = (name: string, roles: Role[], { bulk = 1, attack = 1 } = {}): Ground => ({
  name,
  build: (rng, _, level) => {
    const [low, high] = tiersAt(level);
    const chosen = new Set<(typeof WILD_SPECIES)[number]>();
    for (const role of roles) chosen.add(pick(rng, WILD_SPECIES.filter((species) => species.role === role && species.tier >= low && species.tier <= high && !chosen.has(species))));
    return {
      grade: 'elite',
      foes: [...chosen].map((species) => {
        const stats = creatureStats(species, level, 1, 'even');
        return unitSetup(species, level, { ...stats, hp: Math.round(stats.hp * bulk), atk: Math.round(stats.atk * attack) }, rankAt(level));
      }),
    };
  },
});
const warden = (islandId: string): Ground => {
  const { fight, name } = ISLANDS.find(({ id }) => id === islandId)!.nodes.find((node) => node.fight?.boss)!;
  return { name: `Warden, ${name}`, build: (rng, team, level) => ({ grade: 'boss', boss: fight!.boss!.rule, weather: fight!.weather, foes: buildFight(rng, { ...fight!, level }, team) }) };
};
const sleeper = (id: SleeperId): Ground => ({
  name: `Sleeper, ${getSleeper(id).species}`,
  build: (_, __, level) => {
    const depth = ([1, 2, 3] as Depth[]).reduce((best, each) => {
      const off = (one: Depth) => Math.abs(getSleeper(id).depths[one].level - level);
      return off(each) < off(best) ? each : best;
    });
    return { grade: 'elite', sleeper: { id, depth }, foes: buildSleeper({ id, depth }) };
  },
});

export const GROUNDS: Ground[] = [
  mix('tide', 'frost'), mix('ember', 'stone'), mix('gale', 'spark'), mix('bloom', 'venom'), mix('gloom', 'lumen'),
  // Here the foes really follow the team
  { name: 'High Stakes', build: (rng, team) => ({ grade: 'elite', foes: buildEnemies(rng, 'highStakes', team), commands: RIVAL_COMMANDS }) },
  trade('three who strike', ['Combat', 'Combat', 'Combat']),
  trade('three in the way', ['Tanker', 'Tanker', 'Tanker']),
  trade('three who mend', ['Support', 'Support', 'Combat']),
  trade('a long fight', ['Tanker', 'Combat', 'Support'], { bulk: 2.2, attack: 0.8 }),
  warden('drybell'), warden('lanternmire'), warden('kiln'), warden('vane'), warden('stillwater'),
  sleeper('harrowhull'), sleeper('axolullaby'), sleeper('fugurnace'),
];

const eased = (foes: UnitSetup[], ease: number) => foes.map((foe) => ({ ...foe, stats: { ...foe.stats, hp: Math.round(foe.stats.hp * ease), atk: Math.round(foe.stats.atk * ease), def: Math.round(foe.stats.def * ease) } }));
const LONGEST = 600;

export interface Bout { won: boolean; rounds: number; left: number }
// What is left says more than who won
export function fight(ground: Ground, team: UnitSetup[], seed: number, { level, ease, policy, commands = FIRST_COMMANDS }: { level: number; ease: number; policy: Policy; commands?: CommandId[] }): Bout {
  const { foes, grade, boss, weather, sleeper: great, commands: words } = ground.build({ rng: seed * 104_729 }, team, level);
  let { state } = createBattle({ seed, teams: [team, eased(foes, ease)], ai: [null, grade], boss, weather, sleeper: great, commands: [commands, words ?? null] });
  for (let i = 0; state.winner === null; i++) {
    if (i > LONGEST) throw new Error(`${ground.name} never ended`);
    state = applyAction(state, activeUnit(state)!.side, policy(state)).state;
  }
  return { won: state.winner === 0, rounds: state.round, left: healthOf(state, 0) - healthOf(state, 1) };
}
const healthOf = (state: BattleState, side: 0 | 1) => {
  const units = state.units.filter((unit) => unit.side === side);
  return alive(state, side).reduce((sum, { hp }) => sum + hp, 0) / units.reduce((sum, { maxHp }) => sum + maxHp, 0);
};

// Foes that these teams beat about half the time
export function fairEase(ground: Ground, teams: UnitSetup[][], { level, policy, tries = 2 }: { level: number; policy: Policy; tries?: number }): number {
  let [low, high] = [0.3, 2.4];
  for (let step = 0; step < 6; step++) {
    const ease = Math.sqrt(low * high);
    const bouts = teams.flatMap((team) => Array.from({ length: tries }, (_, i) => fight(ground, team, 1000 + i, { level, ease, policy })));
    if (bouts.filter(({ won }) => won).length > bouts.length / 2) low = ease; else high = ease;
  }
  return Math.sqrt(low * high);
}
