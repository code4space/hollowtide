import type { Rehearsal } from '@hollowtide/contracts';
import { unfolded } from '../../content/effects.js';
import { skillsFor, ultimateOf } from '../../content/skills.js';
import { speciesNamed, type Species } from '../../content/species.js';
import { applyAction, createBattle } from '../../engine/battle.js';
import { stampOf } from '../../engine/rules.js';
import { unitSetup } from '../../engine/setup.js';
import { creatureStats } from '../../engine/stats.js';
import type { BattleState, Side, Unit, UnitSetup } from '../../engine/types.js';
import { battleView, eventsFor } from '../../engine/view.js';

const LEVEL = 40;
const SEED = 7;
const FRIENDS = ['Brinepup', 'Thimbloom', 'Kitelet'];
const STRAW_MEN = ['Cairnlet', 'Quarrat', 'Kilnadillo'];
// Something to mend, and nobody who falls at once
const FRIENDLY_HEALTH = 0.55;
const STURDY = 2.5;

interface Options { side?: Side; skillId?: string }

function onStage(species: Species, health: number, sturdy = 1): UnitSetup {
  const stats = creatureStats(species, LEVEL, 3, 'even');
  return unitSetup(species, LEVEL, { ...stats, hp: Math.round(stats.hp * sturdy) }, 1, { health });
}

// The real move by the real rules, against foes made of straw
export function rehearse(species: Species, { side = 0, skillId }: Options = {}): Rehearsal {
  const friends = [species, ...FRIENDS.map(speciesNamed).filter(({ id }) => id !== species.id).slice(0, 2)].map((one) => onStage(one, FRIENDLY_HEALTH));
  const foes = STRAW_MEN.map((name) => onStage(speciesNamed(name), 1, STURDY));
  const { state } = createBattle({ seed: SEED, teams: side === 0 ? [friends, foes] : [foes, friends], ai: [null, null] });
  const caster = state.units.find((unit) => unit.side === side)!;
  const [, mate, other] = state.units.filter((unit) => unit.side === side) as [Unit, Unit, Unit];
  const move = skillId ? skillsFor(species).find(({ id }) => id === skillId)! : ultimateOf(caster);
  if (skillId && !caster.skills.some(({ id }) => id === skillId)) caster.skills.push({ id: skillId, rank: 1, cooldown: 0 });
  if (unfolded(move.effects).some(({ kind }) => kind === 'revive')) Object.assign(other, { hp: 0, fainted: true });

  // Hurt a moment ago, for moves that look back
  for (const unit of state.units) if (unit.side === side && !unit.fainted) unit.wounds = [[stampOf(state), Math.round(unit.maxHp * (1 - FRIENDLY_HEALTH))]];

  state.momentum[side] = 100;
  Object.assign(state, { order: [caster.id, ...state.order.filter((id) => id !== caster.id)], turn: 0, turnStarted: true });
  const target = move.target === 'enemy' ? state.units.find((unit) => unit.side !== side)! : move.target === 'ally' ? mate : caster;
  const { state: after, events } = applyAction(state, side, skillId ? { type: 'skill', skillId, target: target.id } : { type: 'ultimate', target: target.id });

  // Computers show their hand, people do not
  const shown = (one: BattleState) => battleView({ ...one, ai: side === 0 ? [null, 'trainer'] : ['trainer', 'trainer'] }, 0, { id: 'rehearsal', mode: 'practice', version: 1, rewards: null, islandId: null });
  const over = events.findIndex(({ t }) => t === 'turn' || t === 'round');
  return { battle: shown(state), after: { ...shown(after), version: 2 }, events: eventsFor(over < 0 ? events : events.slice(0, over), 0) };
}
