import { BELL, BOSS_RULES, CRACKED, FORGE, OMENS, PHASE_TWO_AT, SPORES, TIDE, WIND, type BossRuleId } from '../content/bosses.js';
import type { BossView, WeatherId } from '@hollowtide/contracts';
import { applyCondition, inflict } from './ailments.js';
import { alive, standing, unitOf } from './rules.js';
import { sleeperBroken, sleeperFalls, sleeperPhase, sleeperRound } from './sleepers/index.js';
import type { BattleState, BossState, Scene, Unit } from './types.js';
import { dropBarrier, heal, loseHealth, restoreGuard, stand } from './vitals.js';
import { setWeather } from './weather.js';

interface BossHooks {
  start?: (boss: BossState) => void;
  // Runs before the turn order is set
  round?: (scene: Scene, boss: BossState, lead: Unit) => string | null;
  lands: (scene: Scene, boss: BossState, lead: Unit) => void;
  notice: (boss: BossState) => string;
  gauge?: (boss: BossState) => { value: number; max: number };
  weather?: Record<1 | 2, WeatherId>;
}
const rounds = (count: number) => (count <= 1 ? 'next round' : `in ${count} rounds`);
const team = (scene: Scene) => alive(scene.state, 0);
const hitTeam = (scene: Scene, lead: Unit, share: (unit: Unit) => number) => {
  for (const unit of team(scene)) loseHealth(scene, unit, unit.maxHp * share(unit), { source: 'boss', by: lead });
};
const healthiest = (state: BattleState, count: number) =>
  alive(state, 0).filter((unit) => !unit.status).sort((a, b) => b.hp / b.maxHp - a.hp / a.maxHp).slice(0, count);

const HOOKS: Record<BossRuleId, BossHooks> = {
  tollingBell: {
    lands: (scene, _boss, lead) => {
      hitTeam(scene, lead, () => BELL.damage);
      for (const unit of team(scene)) applyCondition(scene, unit, { id: 'muffled', turns: 1 }, lead);
    },
    notice: ({ wait }) => `The bell tolls ${rounds(wait)}`,
  },
  creepingSpores: {
    round: (scene, boss, lead) => {
      const targets = healthiest(scene.state, SPORES.targets[boss.phase]);
      for (const unit of targets) inflict(scene, unit, 'poison', lead);
      return targets.length ? 'Spores settle on your healthiest!' : null;
    },
    lands: (scene, _boss, lead) => {
      const sick = team(scene).filter(({ status }) => status?.kind === 'poison');
      hitTeam(scene, lead, (unit) => SPORES.damage + (sick.includes(unit) ? SPORES.poisoned : 0));
      if (sick.length) heal(scene, lead, lead.maxHp * SPORES.drinks * sick.length);
    },
    notice: ({ phase }) => (phase === 1 ? 'Spores drift to your healthiest member each round' : 'Spores drift to your two healthiest members each round'),
  },
  forgeCycle: {
    start: (boss) => { boss.count = FORGE.rounds[1] + 1; },
    round: (_scene, boss) => {
      boss.count -= 1;
      if (boss.count > 0) return null;
      boss.count = FORGE.rounds[boss.phase];
      boss.flipped = !boss.flipped;
      return boss.flipped ? 'The furnace cools and hardens!' : 'The furnace glows white hot!';
    },
    lands: (scene, _boss, lead) => {
      hitTeam(scene, lead, () => FORGE.damage);
      for (const unit of team(scene)) inflict(scene, unit, 'burn', lead);
    },
    notice: ({ count, flipped }) => (flipped ? `Tempered: takes half damage. Molten ${rounds(count)}` : `Molten: hit it now. Tempered ${rounds(count)}`),
  },
  turningWind: {
    start: (boss) => { boss.count = WIND.rounds + 1; },
    round: (scene, boss, lead) => {
      const { state } = scene;
      const last = boss.phase === 2 ? unitOf(state, [...state.order].reverse().find((id) => id.startsWith('a') && standing(state, id))) : undefined;
      if (last) loseHealth(scene, last, last.maxHp * WIND.damage, { source: 'boss', by: lead });
      boss.count -= 1;
      if (boss.count > 0) return last ? 'The gale catches whoever acted last!' : null;
      boss.count = WIND.rounds;
      boss.flipped = !boss.flipped;
      return boss.flipped ? 'The wind turns against you. The slowest act first!' : 'The wind settles. The fastest act first!';
    },
    lands: (scene, _boss, lead) => {
      for (const unit of team(scene)) dropBarrier(scene, unit);
      hitTeam(scene, lead, () => WIND.gust);
    },
    notice: ({ count, flipped }) => `${flipped ? 'Headwind: slowest first' : 'Tailwind: fastest first'}. Turns ${rounds(count)}`,
  },
  heldTide: {
    round: (_scene, boss) => { boss.pushed = false; boss.count += TIDE.rise; return null; },
    lands: (scene, _boss, lead) => hitTeam(scene, lead, () => TIDE.damage),
    notice: ({ omen, pushed }) => (omen ? 'The wave breaks next round. Raise your barriers!' : pushed ? 'You pushed the water back' : 'Hit a weakness to push the water back'),
    gauge: ({ count, phase }) => ({ value: count, max: TIDE.top[phase] }),
    weather: { 1: 'springTide', 2: 'longDusk' },
  },
};

export function newBoss(rule: BossRuleId): BossState {
  const boss: BossState = { rule, lead: 'b0', phase: 1, count: 0, flipped: false, pushed: false, wait: OMENS[rule].every[1], omen: null };
  HOOKS[rule].start?.(boss);
  return boss;
}
export function bossView(boss: BossState, active: boolean): BossView {
  const { rule, phase, omen } = boss;
  const { name, describe, endText } = BOSS_RULES[rule];
  return {
    name, phase, sleeper: null, rule: describe(phase), notice: active ? HOOKS[rule].notice(boss) : endText, gauge: HOOKS[rule].gauge?.(boss) ?? null,
    omen: active && omen ? { name: OMENS[rule].name, text: OMENS[rule].text, roundsLeft: omen.rounds } : null,
  };
}
const announce = ({ events }: Scene, boss: BossState, text: string, active = true) => events.push({ t: 'boss', text, boss: bossView(boss, active) });

// The water carries its own clock
const waveIsDue = ({ rule, count, phase }: BossState) => (rule === 'heldTide' ? count >= TIDE.top[phase] : true);
const waveIsNear = ({ rule, count, phase, wait }: BossState) => (rule === 'heldTide' ? count + TIDE.rise >= TIDE.top[phase] : wait <= 1);
function stepOmen(scene: Scene, boss: BossState, lead: Unit): string | null {
  const { every, draws, lands } = OMENS[boss.rule];
  if (boss.omen && waveIsDue(boss)) {
    Object.assign(boss, { omen: null, wait: every[boss.phase], ...(boss.rule === 'heldTide' && { count: 0 }) });
    HOOKS[boss.rule].lands(scene, boss, lead);
    return lands;
  }
  if (lead.broken) return null;
  if (!boss.omen) boss.wait -= 1;
  const announced = boss.omen !== null;
  boss.omen = waveIsNear(boss) ? { rounds: 1 } : null;
  return boss.omen && !announced ? draws : null;
}
export function bossRound(scene: Scene) {
  sleeperRound(scene);
  const { boss } = scene.state;
  if (!boss || !standing(scene.state, boss.lead)) return;
  const lead = unitOf(scene.state, boss.lead)!;
  // Shows the text before its damage
  const slot = scene.events.length;
  const weather = HOOKS[boss.rule].weather?.[boss.phase];
  if (weather && !scene.state.weather) setWeather(scene, weather);
  const texts = [HOOKS[boss.rule].round?.(scene, boss, lead), stepOmen(scene, boss, lead)].filter(Boolean);
  scene.events.splice(slot, 0, { t: 'boss', text: texts.join(' '), boss: bossView(boss, true) });
}
// Breaking the Guard stops the big move and leaves an opening
export function bossBroken(scene: Scene, unit: Unit) {
  sleeperBroken(scene, unit);
  const { boss } = scene.state;
  if (!boss?.omen || boss.lead !== unit.id || unit.hp <= 0) return;
  Object.assign(boss, { omen: null, wait: OMENS[boss.rule].every[boss.phase], ...(boss.rule === 'heldTide' && { count: 0 }) });
  announce(scene, boss, OMENS[boss.rule].stopped);
  applyCondition(scene, unit, { id: 'marked', turns: 2 }, unit);
}
export function bossPhase(scene: Scene) {
  sleeperPhase(scene);
  const { boss } = scene.state;
  if (!boss) return;
  const lead = unitOf(scene.state, boss.lead)!;
  if (boss.phase === 2 || lead.hp <= 0 || lead.hp > lead.maxHp * PHASE_TWO_AT) return;
  boss.phase = 2;
  boss.wait = Math.min(boss.wait, OMENS[boss.rule].every[2]);
  if (boss.rule === 'forgeCycle') boss.count = 1;
  lead.def = Math.round(lead.def * CRACKED.defence);
  lead.maxGuard = Math.max(1, lead.maxGuard - CRACKED.guard);
  announce(scene, boss, BOSS_RULES[boss.rule].phaseText);
  const weather = HOOKS[boss.rule].weather?.[2];
  if (weather) setWeather(scene, weather);
  if (lead.broken) stand(scene, lead);
  restoreGuard(scene, lead, lead.maxGuard);
}
export function bossFalls(scene: Scene, unit: Unit) {
  sleeperFalls(scene, unit);
  const { boss } = scene.state;
  if (boss?.lead !== unit.id) return;
  boss.omen = null;
  announce(scene, boss, BOSS_RULES[boss.rule].endText, false);
}
export function weaknessHit(scene: Scene, attacker: Unit) {
  const { boss } = scene.state;
  if (boss?.rule !== 'heldTide' || attacker.side !== 0 || boss.pushed || !standing(scene.state, boss.lead)) return;
  boss.pushed = true;
  boss.count = Math.max(0, boss.count - 1);
  announce(scene, boss, '');
}
export function poisonTicked(scene: Scene, unit: Unit, amount: number) {
  const { boss } = scene.state;
  if (boss?.rule === 'creepingSpores' && unit.side === 0) heal(scene, unitOf(scene.state, boss.lead)!, amount);
}
export function slowestFirst(state: BattleState, isNextRound = false): boolean {
  const { boss } = state;
  if (boss?.rule !== 'turningWind' || !standing(state, boss.lead)) return false;
  const turns = isNextRound && boss.count <= 1;
  return turns ? !boss.flipped : boss.flipped;
}
