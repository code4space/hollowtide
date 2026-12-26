import type { BattleEvent, BattleMode, BattleRewards, BattleView, IntentHit, IntentView, PracticeId, UltimateView, UnitView } from '@hollowtide/contracts';
import { natureOf } from '../content/companions.js';
import { CONDITIONS } from '../content/conditions.js';
import { defenceProfile } from '../content/elements.js';
import { explain } from '../content/facts.js';
import { PASSIVES, trainingOf, ultimateOf } from '../content/skills.js';
import { getSpecies, spriteOf } from '../content/species.js';
import { traitOf } from '../content/traits.js';
import { describeAction, planNow } from './ai.js';
import { bossView } from './bosses.js';
import { captainOf, captainView } from './captain.js';
import { chainOn } from './chain.js';
import { drillView } from './drills/index.js';
import { forecastFor, intentHits, scriptHits } from './forecast.js';
import { nextRound } from './order.js';
import { quirkView } from './quirks/read.js';
import { activeUnit, leads, pressureOf, skillDef, standing } from './rules.js';
import { describeScript, isScripted, keepsTo, movesOf, raisedIntent, returnsIn, sleeperView } from './sleepers/index.js';
import { summonView } from './summons.js';
import { covererOf } from './targets.js';
import type { BattleState, NextHit, Side, Unit } from './types.js';
import { weatherView } from './weather.js';

// A person keeps its hand hidden
const isVeiled = ({ ai }: BattleState, unit: Unit, viewer: Side) => unit.side !== viewer && ai[unit.side] === null;
const relative = (side: Side, viewer: Side) => (side === viewer ? 0 : 1) as Side;

function nextHitText({ power, crit, guard, hits, burns, seeks }: NextHit): string | null {
  const parts = [
    ...(power > 0.005 ? [`+${Math.round(power * 100)}% damage`] : []), ...(crit ? ['certain to be critical'] : []),
    ...(guard ? [`chips ${guard} more Guard`] : []), ...(hits ? [`${hits} more hits`] : []), ...(burns ? ['burns'] : []),
    ...(seeks ? ['finds a weakness'] : []),
  ];
  return parts.length ? `Next hit: ${parts.join(', ')}` : null;
}

export function ultimateView(unit: Pick<Unit, 'kit'>, skills: { rank: number }[] = []): UltimateView {
  const { id, name, description, target, element, effects } = ultimateOf(unit);
  return { id, name, description, target, element, facts: explain(effects), training: Math.round((trainingOf(skills) - 1) * 100) };
}
const withHits = (intent: IntentView, hits: IntentHit[]): IntentView => ({ ...intent, ...(hits.length && { hits }) });
function intentView(state: BattleState, unit: Unit): UnitView['intent'] {
  // Whatever is up stays in sight until it falls
  if (unit.tell && unit.hp > 0) return withHits(raisedIntent(state, unit, unit.tell), scriptHits(state, unit, keepsTo(state, unit, { type: 'script', ...unit.tell })));
  if (!unit.intent) return null;
  if (unit.intent.action.type === 'script') {
    const script = keepsTo(state, unit, unit.intent.action);
    return withHits(describeScript(state, script, unit.intent.danger), scriptHits(state, unit, script));
  }
  const action = planNow(state, unit, unit.intent.action);
  if (!action) return { label: 'Thinking again', targetId: null, danger: 'low', unsure: true };
  return withHits({ label: describeAction(unit, action), targetId: 'target' in action ? action.target : null, danger: action.type === 'flee' ? 'low' : unit.intent.danger }, intentHits(state, unit, action));
}
function backIn(state: BattleState, unit: Unit): Pick<UnitView, 'backIn'> {
  const rounds = returnsIn(state, unit);
  return rounds === null ? {} : { backIn: rounds };
}
function unitView(state: BattleState, unit: Unit, viewer: Side): UnitView {
  const veiled = isVeiled(state, unit, viewer);
  return {
    id: unit.id, side: relative(unit.side, viewer), boss: leads(state, unit), part: isScripted(unit) && !leads(state, unit), ...(unit.away && { away: true }), ...backIn(state, unit), name: unit.name, level: unit.level, elements: unit.elements, role: unit.role, tier: unit.tier,
    sprite: spriteOf(getSpecies(unit.speciesId)), nature: natureOf(getSpecies(unit.speciesId)), look: unit.look ?? null, rank: unit.rank ?? 0, hp: unit.hp, maxHp: unit.maxHp, barrier: unit.barrier, guard: unit.guard, maxGuard: unit.maxGuard,
    broken: unit.broken, stats: { atk: unit.atk, def: unit.def, spd: unit.spd }, ...defenceProfile(unit.elements),
    status: unit.status && { kind: unit.status.kind, turns: unit.status.turns },
    conditions: unit.conditions.map(({ id, turns, amount, stock = 0 }) => {
      const { name, good, describe } = CONDITIONS[id];
      return { id, name, good, turns, description: describe(Math.round(amount * 100), stock) };
    }),
    effects: {
      taunting: unit.taunting, anchored: unit.anchored, extraTurn: unit.extraTurn,
      hidden: unit.hidden, coveredBy: covererOf(state, unit)?.id ?? null, nextHit: unit.next && !veiled ? nextHitText(unit.next) : null,
      chain: chainOn(state, unit)?.links ?? 0,
    },
    trait: veiled && !unit.traitShown ? null : traitOf(unit), passive: PASSIVES[unit.role],
    skills: isScripted(unit) ? movesOf(state, unit).map(({ id, name, description, target, element, effects }) => (
      { id, name, description, target, element, slot: 'knack', signature: false, cooldown: 0, cooldownLeft: 0, facts: explain(effects) }
    )) : unit.skills.filter(({ shown }) => shown || !veiled).map((owned) => {
      const { id, name, description, target, element, cooldown, slot, anyone, effects } = skillDef(unit, owned.id)!;
      return { id, name, description, target, element, slot, signature: slot === 'signature', cooldown, cooldownLeft: owned.cooldown, facts: explain(effects), ...(anyone && { anyone }) };
    }),
    ultimate: veiled ? null : ultimateView(unit, unit.skills),
    intent: intentView(state, unit), ...(unit.quirk && { quirk: quirkView(state, unit) }),
  };
}

// Numbers must not give away what a person has not shown
function publicState(state: BattleState, viewer: Side): BattleState {
  if (!state.units.some((unit) => isVeiled(state, unit, viewer) && !unit.traitShown)) return state;
  return { ...state, units: state.units.map((unit) => (isVeiled(state, unit, viewer) && !unit.traitShown ? { ...unit, masked: true } : unit)) };
}
function forecast(state: BattleState, viewer: Side) {
  const known = publicState(state, viewer);
  const unit = known.winner === null ? activeUnit(known) : null;
  return unit && unit.side === viewer && !known.ai[viewer] ? forecastFor(known, unit) : [];
}

interface Card { id: string; mode: BattleMode; version: number; rewards: BattleRewards | null; islandId: string | null; lesson?: PracticeId | null }
export function battleView(state: BattleState, viewer: Side, { id, mode, version, rewards, islandId, lesson = null }: Card): BattleView {
  return {
    id, mode, version, rewards, islandId, lesson, round: state.round, activeUnit: state.winner === null ? activeUnit(state)?.id ?? null : null, order: state.order,
    nextOrder: state.winner === null ? nextRound(state).map((unit) => unit.id) : [],
    units: state.units.map((unit) => unitView(state, unit, viewer)),
    momentum: viewer === 0 ? state.momentum : [state.momentum[1], state.momentum[0]],
    teamBonuses: state.bonuses[viewer], winner: state.winner === null ? null : relative(state.winner, viewer),
    boss: state.boss ? bossView(state.boss, standing(state, state.boss.lead)) : sleeperView(state), drill: drillView(state),
    captain: captainView(state, viewer), rivalResolve: captainOf(state, viewer === 0 ? 1 : 0)?.resolve ?? null, summons: (state.summons ?? []).map((each) => summonView(each, viewer)),
    weather: weatherView(state), pressure: Math.round(pressureOf(state) * 100), forecast: forecast(state, viewer),
  };
}

export const eventsFor = (events: BattleEvent[], viewer: Side): BattleEvent[] => viewer === 0 ? events : events.map((event) => {
  if (event.t === 'momentum' || event.t === 'command' || event.t === 'resolve') return { ...event, side: relative(event.side, viewer) };
  if (event.t === 'summon') return { ...event, summon: { ...event.summon, side: relative(event.summon.side, viewer) } };
  if (event.t === 'end') return { ...event, winner: relative(event.winner, viewer) };
  return event;
});
