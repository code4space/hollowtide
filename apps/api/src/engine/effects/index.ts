import type { EffectKind, SkillEffect } from '../../content/effects.js';
import { passRule, spreadRule, statusRule } from './ailing.js';
import { barrierRule, cureRule, giveRule, glassRule, healRule, mendRule, restoreRule, tieRule } from './care.js';
import { assistRule, douseRule, hitRule, recoilRule, repayRule } from './hits.js';
import { againRule, anchorRule, chipRule, crushRule, encoreRule, feastRule, musterRule, reviveRule, ripenRule, summonRule, volleyRule } from './grand.js';
import type { Cast, Plan, Rule, Worth } from './kinds.js';
import { laterRule, mishapRule, snuffRule } from './nested.js';
import { conditionRule, devourRule, releaseRule, stealRule, stripRule, swallowRule } from './spells.js';
import { coverRule, hideRule, lureRule, napRule, tauntRule } from './stance.js';
import { buryRule, dischargeRule, gatherRule, spendRule } from './stocks.js';
import { delayRule, hurryRule, momentumRule, readyRule, refreshRule, rollRule, sapRule, stormRule, weatherRule } from './tempo.js';

const RULES: { [K in EffectKind]: Rule<K> } = {
  hit: hitRule, assist: assistRule, recoil: recoilRule, douse: douseRule, repay: repayRule,
  heal: healRule, restore: restoreRule, barrier: barrierRule, mend: mendRule, cure: cureRule, tie: tieRule, give: giveRule, glass: glassRule,
  status: statusRule, spread: spreadRule, pass: passRule,
  condition: conditionRule, strip: stripRule, steal: stealRule, devour: devourRule, swallow: swallowRule, release: releaseRule,
  gather: gatherRule, spend: spendRule, bury: buryRule, discharge: dischargeRule,
  taunt: tauntRule, lure: lureRule, hide: hideRule, cover: coverRule, nap: napRule,
  momentum: momentumRule, sap: sapRule, refresh: refreshRule, hurry: hurryRule, delay: delayRule, weather: weatherRule, ready: readyRule,
  roll: rollRule, storm: stormRule, later: laterRule, snuff: snuffRule, mishap: mishapRule,
  volley: volleyRule, summon: summonRule, encore: encoreRule, revive: reviveRule, feast: feastRule, ripen: ripenRule, again: againRule, anchor: anchorRule, chip: chipRule, crush: crushRule, muster: musterRule,
};
// The registry pairs each kind with its own rule
const ruleOf = (effect: SkillEffect) => RULES[effect.kind] as unknown as { apply: (cast: Cast, effect: SkillEffect) => void; worth: (plan: Plan, effect: SkillEffect) => Worth | number };

export function runEffects(cast: Cast, effects: SkillEffect[]) {
  for (const effect of effects) {
    if (cast.user.hp <= 0) return;
    ruleOf(effect).apply(cast, effect);
  }
}
export function judge(plan: Plan, effects: SkillEffect[]): Worth {
  const total: Worth = { score: 0, damage: 0 };
  for (const effect of effects) {
    const worth = ruleOf(effect).worth(plan, effect);
    total.score += typeof worth === 'number' ? worth : worth.score;
    if (typeof worth !== 'number') total.damage += worth.damage;
  }
  return total;
}
export type { Cast, Plan, Worth } from './kinds.js';
