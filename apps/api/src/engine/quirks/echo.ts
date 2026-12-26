import { COPYCAT } from '../../content/quirks.js';
import { RANK_BONUS, type SkillDef } from '../../content/skills.js';
import { judge } from '../effects/index.js';
import type { Plan } from '../effects/kinds.js';
import { alive, elementOf, foesOf, matesToCome, placeOf, weakestOf, willAct } from '../rules.js';
import { isAwake } from './read.js';

const UNSURE = 0.35;
// A skill that a copycat hears comes back
export function echoRisk({ state, user, sight }: Pick<Plan, 'state' | 'user' | 'sight'>, skill: SkillDef, rank: number): number {
  const cat = foesOf(state, user).find((foe) => foe.quirk?.id === 'copycat' && isAwake(foe) && willAct(state, foe));
  if (!cat) return 0;
  const target = skill.target === 'enemy' ? user : skill.target === 'ally' ? weakestOf(alive(state, cat.side)) ?? cat : cat;
  const boost = COPYCAT.share * (1 + (rank - 1) * RANK_BONUS);
  const { score } = judge({ state, user: cat, target, element: skill.element ?? elementOf(cat), boost, sight, skilled: false }, skill.effects);
  const isLast = !matesToCome(state, user).some((mate) => placeOf(state, mate) < placeOf(state, cat));
  return Math.max(0, score) * (isLast ? 1 : UNSURE);
}
