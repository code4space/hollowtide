import type { ConditionId, FactIcon, FactView, WeatherId } from '@hollowtide/contracts';
import { CONDITIONS, FUSE_GROWS, RIPENS } from './conditions.js';
import type { ConditionEffect, EffectKind, HitEffect, Receiver, SkillEffect } from './effects.js';
import { retold, strengthened } from './strength.js';
import { SUMMONS } from './summons.js';
import { WEATHERS } from './weather.js';

const percent = (share: number) => `${Math.round(share * 100)}%`;
const WHO: Record<Receiver, string> = {
  target: 'target', self: 'self', team: 'whole team', foes: 'every foe', others: 'the other foes', next: 'next teammate', weakest: 'weakest teammate',
};
const turnsText = (turns: number) => (turns ? `${turns} ${turns === 1 ? 'turn' : 'turns'}` : 'until its next turn');
const fact = (icon: FactIcon, text: string): FactView => ({ icon, text });
const BONUS = { wounded: 'below half HP', drawn: 'while a teammate holds the foes', risen: 'after tipping over', burn: 'on burning foes', poison: 'on poisoned foes', chill: 'on chilled foes', shock: 'on shocked foes', sleep: 'on sleeping foes' };

function hitFacts({ power, to, hits = 1, bonus, perFoe, perHeld, roll, critBonus, guardDamage, ignoreDefence, ignoresIfDrawn, piercing, sureIfMarked, drain, splash, uses, hitsIfFaster, spendsBarrier }: HitEffect): FactView[] {
  return [
    fact('damage', `${hits > 1 ? `${hits} x ` : ''}${percent(power)} damage, ${to === 'foes' ? 'every foe' : 'one foe'}${uses === 'def' ? ', from defence' : ''}`),
    ...(hitsIfFaster ? [fact('damage', `${hitsIfFaster} more hits if faster`)] : []),
    ...(bonus ? [fact('damage', `+${percent(bonus.by)} ${BONUS[bonus.when]}`)] : []),
    ...(perFoe ? [fact('damage', `+${percent(perFoe.by)} for each foe with ${perFoe.status}`)] : []),
    ...(perHeld ? [fact('damage', `+${percent(perHeld)} for each effect held`)] : []),
    ...(roll ? [fact('damage', roll > 1 ? 'Its roll counts double' : 'Its roll adds to it')] : []),
    ...(spendsBarrier ? [fact('damage', 'Adds the whole own barrier')] : []),
    ...(critBonus ? [fact('damage', `+${percent(critBonus)} critical chance`)] : []),
    ...(sureIfMarked ? [fact('damage', 'Certain critical on a Marked foe')] : []),
    ...(ignoreDefence ? [fact('damage', `Ignores ${percent(ignoreDefence)} of the defence`)] : []),
    ...(ignoresIfDrawn ? [fact('damage', 'Ignores all defence while a teammate holds the foes')] : []),
    ...(piercing ? [fact('damage', 'Goes through barriers')] : []),
    ...(guardDamage ? [fact('guard', `Chips ${guardDamage} more Guard`)] : []),
    ...(splash ? [fact('damage', `${percent(splash)} of it on the other foes`)] : []),
    ...(drain ? [fact('heal', `Restores ${percent(drain)} of the damage`)] : []),
  ];
}

const COUNTED: ConditionId[] = ['fuse', 'threads', 'seeded'];
function conditionFacts({ id, to, turns, amount = CONDITIONS[id].amount }: ConditionEffect): FactView[] {
  const { name, good, describe } = CONDITIONS[id];
  const what = id === 'fuse' ? `Hits for ${percent(amount)} when it runs out, ${percent(FUSE_GROWS)} more per hit until then` : describe(Math.round(amount * 100), 0);
  const text = COUNTED.includes(id) ? what.replace(/\. They hold.*/, '') : what;
  return [fact(good ? 'buff' : 'debuff', `${name}, ${WHO[to]}, ${turnsText(turns)}: ${text}`)];
}
const weatherName = (id: WeatherId) => WEATHERS[id].name;

type Explain = { [K in EffectKind]: (effect: Extract<SkillEffect, { kind: K }>) => FactView[] };
const EXPLAIN: Explain = {
  hit: hitFacts,
  condition: conditionFacts,
  volley: ({ power, shots, critBonus }) => [fact('damage', `${shots} ${shots === 1 ? 'shot' : 'shots'} of ${percent(power)}, random foes`), ...(critBonus ? [fact('damage', `+${percent(critBonus)} critical chance`)] : [])],
  assist: ({ power, ifMarked }) => [fact('damage', `Each teammate strikes too: ${percent(power)}, or ${percent(ifMarked)} if Marked`)],
  muster: ({ power }) => [fact('damage', `Everyone strikes one foe: ${percent(power)} each`)],
  recoil: ({ share }) => [fact('special', `Costs ${percent(share)} of its own HP`)],
  status: ({ status, chance, to }) => [fact('status', `${chance < 1 ? `${percent(chance)} chance of ` : ''}${status}, ${WHO[to]}`)],
  spread: ({ status }) => [fact('status', `Spreads ${status} to every foe`)],
  douse: ({ status, power }) => [fact('damage', `Puts out every ${status}: ${percent(power)} damage each`)],
  ripen: ({ status, boost = 1 }) => [fact('damage', `${RIPENS} turns of ${status} hurt at once${boost > 1 ? `, ${percent(boost - 1)} harder` : ''}`)],
  pass: ({ to }) => [fact('special', `Everything bad on ${to ? 'the team' : 'the target'} goes to the healthiest foe`)],
  heal: ({ share, to, spills, perFoe, perHeld }) => [
    ...(share ? [fact('heal', `Restores ${percent(share)} HP, ${WHO[to]}`)] : []),
    ...(perFoe ? [fact('heal', `${share ? '+' : ''}${percent(perFoe.by)} HP for each foe with ${perFoe.status}`)] : []),
    ...(perHeld ? [fact('heal', `+${percent(perHeld)} for each effect held`)] : []),
    ...(spills ? [fact('barrier', 'What is not needed becomes a barrier')] : []),
  ],
  tie: ({ share, turns }) => [fact('buff', `Healing one heals the weakest other by ${percent(share)}, ${turnsText(turns)}`)],
  restore: ({ share, to }) => [fact('heal', `Gives back ${percent(share)} of the HP lost since its last turn, ${WHO[to]}`)],
  revive: ({ share, otherwise }) => [
    fact('special', `A fallen teammate stands up with ${percent(share)} HP`),
    ...explain(otherwise).map(({ icon, text }) => fact(icon, `If nobody has fallen: ${text}`)),
  ],
  barrier: ({ scale, to, perFoe }) => [fact('barrier', `${scale >= 2 ? 'Strong barrier' : scale < 1 ? 'Thin barrier' : 'Barrier'}, ${WHO[to]}${perFoe ? `, +${percent(perFoe.by)} for each foe with ${perFoe.status}` : ''}`)],
  give: ({ to }) => [fact('barrier', `Raises a barrier and gives it to ${to === 'team' ? 'every teammate' : 'the target'}`)],
  glass: ({ share, scale, turns }) => [fact('barrier', `Its glass takes ${percent(share)} of every hit on the team, ${turnsText(turns)}, and breaks at ${percent(scale)} of its HP`)],
  crush: ({ share, to }) => [fact('damage', `${percent(share)} of max HP, ${to === 'foes' ? 'every foe' : 'one foe'}`)],
  mend: ({ guard, to }) => [fact('guard', `Mends ${guard} Guard, ${WHO[to]}`)],
  chip: ({ guard }) => [fact('guard', `Chips ${guard} Guard`)],
  cure: ({ to }) => [fact('special', `Cures everything bad, ${WHO[to]}`)],
  strip: ({ to }) => [fact('debuff', `Washes away the barrier and one buff, ${to ? 'every foe' : 'target'}`)],
  steal: ({ what }) => [fact('special', what === 'barrier' ? 'Takes over the barrier' : 'Takes over one buff')],
  devour: () => [fact('heal', 'Eats the barrier and heals by as much')],
  swallow: () => [fact('special', 'Swallows one effect and holds it')],
  feast: () => [fact('special', 'Swallows a buff of every foe and all that is bad on the team')],
  release: () => [fact('special', 'Lets out everything it holds')],
  roll: ({ by, upTo }) => [fact('buff', `Its roll grows by ${percent(by)}, up to ${percent(upTo)}`)],
  storm: ({ power }) => [fact('special', `Whoever acts first next round is struck for ${percent(power)}`)],
  later: ({ effects }) => explain(effects).map(({ icon, text }) => fact(icon, `Next turn: ${text}`)),
  snuff: ({ status, gives }) => explain(gives).map(({ icon, text }) => fact(icon, `If it had ${status}: ${text}`)),
  ready: ({ to, power, crit, guard, hits, burns, seeks }) => {
    const parts = [
      ...(power ? [`${percent(power)} harder`] : []), ...(crit ? ['critical'] : []), ...(guard ? [`chips ${guard} more Guard`] : []), ...(hits ? [`${hits} more hits`] : []), ...(burns ? ['burns'] : []),
      ...(seeks ? ['counts as a weakness hit'] : []),
    ];
    return [fact('buff', `Next hit${to === 'team' ? ' of everyone' : to ? ' of the target' : ''}: ${parts.join(', ')}`)];
  },
  momentum: ({ amount }) => [fact('momentum', `+${amount} Momentum`)],
  sap: ({ amount }) => [fact('momentum', `The other side loses ${amount} Momentum`)],
  refresh: ({ turns, to }) => [fact('tempo', `Cooldowns -${turns}, ${WHO[to]}`)],
  hurry: ({ to }) => [fact('tempo', { target: 'Target acts next', self: 'Acts first next round', next: 'Next teammate acts right after', team: 'Teammates still to act go next' }[to])],
  delay: ({ to }) => [fact('tempo', `Moves ${to ? 'every foe' : 'the target'} to the end of the round`)],
  weather: ({ id, keeps }) => [fact('weather', id ? `Brings ${weatherName(id)}${keeps ? `, or keeps the weather ${keeps} more rounds` : ''}` : 'Clears the weather')],
  taunt: () => [fact('stance', 'Foes must target it until its next turn')],
  lure: () => [fact('stance', 'The target must aim at it next turn')],
  hide: () => [fact('stance', 'Cannot be targeted until its next turn')],
  cover: () => [fact('stance', 'Takes every hit meant for the target until its next turn')],
  summon: ({ id, rounds, boost = 1 }) => {
    const { name, description, effects } = SUMMONS[id];
    return [fact('summon', `${name}, ${rounds} rounds: ${retold(description, effects, strengthened(effects, boost))}`)];
  },
  encore: ({ share }) => [fact('special', `Each teammate repeats its last skill at ${percent(share)}`)],
  again: () => [fact('tempo', 'One more turn if the target falls')],
  anchor: ({ to }) => [fact('stance', `${to === 'team' ? 'Nobody on the team' : 'It'} can drop below 1 HP until their next turn`)],
};

// Read from the rules, so the words never disagree with them
export const explain = (effects: SkillEffect[]): FactView[] => effects.flatMap((effect) => (EXPLAIN[effect.kind] as (effect: SkillEffect) => FactView[])(effect));
