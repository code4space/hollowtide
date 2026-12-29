import { CONDITIONS } from '../content/conditions.js';
import { ELEMENT_SKILLS, statusOfElement } from '../content/skills.js';
import { REACTION_MOMENTUM, REACTIONS } from '../content/reactions.js';
import type { Element, StatusKind } from '@hollowtide/contracts';
import { tickAmount } from './ailments.js';
import { averageDamage, slipChance } from './damage.js';
import { auraOf } from './quirks/read.js';
import { isOut, overlaid, rulesOf } from './traits.js';
import { alive, conditionOf, elementOf, foeOf, foesOf, mates, skillDef, willAct } from './rules.js';
import type { BattleState, Unit } from './types.js';

const USUAL_POWER = 1.2;
const SURE = { soon: 0.75, later: 0.45 };
// A full bar is worth about half a health bar
export const PER_MOMENTUM = 0.005;
export const skillElement = ({ elements }: Pick<Unit, 'elements'>) => elements[1] ?? elements[0]!;
const idle = (unit: Unit) => unit.broken || isOut(unit);

// What the AI expects of the coming round, worked out once
export class Foresight {
  private readonly threats = new Map<Unit, number>();
  private readonly outputs = new Map<Unit, number>();
  private readonly bar: number;
  constructor(readonly state: BattleState, readonly user: Unit, readonly planning: boolean) {
    const team = alive(state, user.side);
    this.bar = (1.3 * team.reduce((total, unit) => total + unit.maxHp, 0)) / Math.max(1, team.length);
  }
  // Giant health bars would make damage look useless
  share(unit: Unit, amount: number) { return amount / Math.min(unit.maxHp, this.bar); }
  // Usual damage of one turn, and what it brings out in others
  output(unit: Unit): number { return this.own(unit) + auraOf(this.state, unit, (mate) => this.own(mate)); }
  private own(unit: Unit): number {
    const known = this.outputs.get(unit);
    if (known !== undefined) return known;
    const foes = foesOf(this.state, unit);
    const total = foes.reduce((sum, foe) => sum + this.share(foe, averageDamage(this.state, unit, foe, { element: elementOf(unit), power: USUAL_POWER })), 0);
    const output = Math.min(1, total / Math.max(1, foes.length));
    this.outputs.set(unit, output);
    return output;
  }
  private aim(foe: Unit, unit: Unit): number {
    if (idle(foe)) return 0.2;
    const team = alive(this.state, unit.side);
    if (foe.luredTo && team.some(({ id }) => id === foe.luredTo)) return foe.luredTo === unit.id ? 1 : 0;
    const taunting = team.filter((mate) => mate.taunting);
    if (taunting.length) return taunting.includes(unit) ? 1 / taunting.length : 0.05;
    if (unit.hidden && team.length > 1) return 0.05;
    const action = foe.intent?.action;
    if (action?.type === 'flee') return 0;
    if (action && 'target' in action && action.target?.[0] === unit.id[0]) return action.target === unit.id ? 1 : 0.1;
    // The hurt are aimed at more often
    const weight = (mate: Unit) => 1.6 - mate.hp / mate.maxHp;
    return weight(unit) / team.reduce((total, mate) => total + weight(mate), 0);
  }
  hitsOn(unit: Unit): number { return foesOf(this.state, unit).reduce((total, foe) => total + this.aim(foe, unit), 0); }
  // Share of its health a unit is about to lose
  threat(unit: Unit): number {
    const known = this.threats.get(unit);
    if (known !== undefined) return known;
    const threat = foesOf(this.state, unit).reduce((total, foe) =>
      total + this.aim(foe, unit) * (1 - slipChance(foe, unit)) * averageDamage(this.state, foe, unit, { element: elementOf(foe), power: USUAL_POWER }) / unit.maxHp, 0);
    this.threats.set(unit, threat);
    return threat;
  }
  // Damage a foe is likely to take from the whole other side
  pressureOn(unit: Unit): number { return 0.6 * foesOf(this.state, unit).reduce((total, foe) => total + this.own(foe), 0); }
  // Chance that slow trouble still finds it standing
  stays(unit: Unit, turns: number): number {
    const doom = (this.pressureOn(unit) * turns) / (2 * Math.max(0.05, unit.hp / unit.maxHp));
    return Math.max(0.25, 1 - doom);
  }

  private triggers(unit: Unit, kind: StatusKind): boolean {
    const { trigger } = REACTIONS[kind];
    return elementOf(unit) === trigger || skillElement(unit) === trigger;
  }
  statusWorth(target: Unit, kind: StatusKind): number {
    if (kind === 'sleep' && rulesOf(target).soundSleep) return -0.05;
    const layer = target.status ? overlaid(this.state, target, kind) : undefined;
    const { lights = 0, coldBlood = false } = layer ? rulesOf(layer) : {};
    const ticks = (of: StatusKind) => tickAmount(this.state, target, of) / target.maxHp;
    const goesOff = lights * ticks('poison');
    if (layer && target.status?.kind === 'burn') return goesOff;
    const tick = ticks(kind);
    // What the old status would still have done
    const lost = layer && target.status ? target.status.turns * ticks(target.status.kind) : 0;
    const output = this.output(target);
    const stays = this.stays(target, 1.5);
    const own = { burn: (tick * 3 + output * 0.4) * stays, poison: tick * (coldBlood ? 8 : 4) * stays, chill: 0.05, shock: output * 0.6 * stays, sleep: output * 1.2 }[kind] + goesOff - lost;
    if (!this.planning) return own;
    const { trigger, more } = REACTIONS[kind];
    const helpers = alive(this.state, foeOf(target.side)).filter((unit) => this.triggers(unit, kind) && !idle(unit));
    if (!helpers.length) return own;
    const soon = helpers.filter((unit) => willAct(this.state, unit));
    const [helper] = soon.length ? soon : helpers;
    const hit = this.share(target, averageDamage(this.state, helper!, target, { element: trigger, power: USUAL_POWER }));
    return own + (hit * more + REACTION_MOMENTUM * PER_MOMENTUM + (kind === 'burn' || kind === 'shock' ? 0.08 : 0.04)) * (soon.length ? SURE.soon : SURE.later);
  }
  markWorth(target: Unit): number {
    if (conditionOf(target, 'marked')) return 0;
    return this.pressureOn(target) * CONDITIONS.marked.amount * 2 + this.callWorth(target);
  }
  // Someone who calls the whole team onto a lit target
  callWorth(target: Unit): number {
    const caller = mates(this.state, this.user).find((mate) => willAct(this.state, mate) && !idle(mate) && this.callOf(mate));
    if (!this.planning || !caller) return 0;
    const { power, ifMarked } = this.callOf(caller)!;
    const joining = mates(this.state, caller).reduce((sum, mate) => sum + averageDamage(this.state, mate, target, { element: elementOf(mate), power: ifMarked - power, borrowed: true }), 0);
    return this.share(target, joining) * SURE.soon;
  }
  private callOf(unit: Unit) {
    return unit.skills.filter(({ cooldown }) => cooldown <= 1).flatMap(({ id }) => skillDef(unit, id)?.effects ?? []).find((effect) => effect.kind === 'assist');
  }
  // A teammate still to act could set this up
  setupComing(element: Element): boolean {
    return mates(this.state, this.user).some((mate) => willAct(this.state, mate) && !idle(mate) && mate.skills.some(({ id, cooldown }) => {
      const sets = statusOfElement(skillDef(mate, id)?.element ?? element);
      return id === ELEMENT_SKILLS[skillElement(mate)].id && cooldown <= 1 && sets !== undefined && REACTIONS[sets].trigger === element;
    }));
  }
}
