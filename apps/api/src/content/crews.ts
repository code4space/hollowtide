import type { Role, StatusKind } from '@hollowtide/contracts';
import { unfolded, type SkillEffect } from './effects.js';
import { REACTIONS } from './reactions.js';
import type { KitId } from './roster.js';
import { leaves, likes, uses, type Cue } from './set-up.js';
import { skillsFor } from './skills.js';
import type { Species } from './species.js';
import { TRAITS } from './traits.js';

export type Wanted = (species: Species) => boolean;
export const role = (...roles: Role[]): Wanted => (species) => roles.includes(species.role);
export const line = (...kits: KitId[]): Wanted => (species) => kits.includes(species.kit);
export const swift: Wanted = ({ base }) => base.spd >= (base.hp + base.atk + base.def + base.spd) * 0.275;
const does = (test: (effect: SkillEffect) => boolean): Wanted => (species) => skillsFor(species).some(({ effects }) => unfolded(effects).some(test));

export const statusOf = (species: Species) => skillsFor(species)[1].effects.flatMap((effect) => (effect.kind === 'status' ? [effect.status] : []))[0];
export const causes = (cue: Cue): Wanted => does(leaves(cue));
export const setsOff = (status: StatusKind): Wanted => ({ elements }) => elements.includes(REACTIONS[status].trigger);
const payoff = (cue: Cue): Wanted => (species) => likes(cue, TRAITS[species.kit].rules) || does(uses(cue))(species);
const guards = does(({ kind }) => kind === 'taunt' || kind === 'cover' || kind === 'glass');
const sweeps = does((effect) => effect.kind === 'hit' && (effect.to === 'foes' || Boolean(effect.splash)));
const anyone: Wanted = () => true;

// What a trio is built around, the others fill up
export const IDEAS: Wanted[][] = [
  ...(Object.keys(REACTIONS) as StatusKind[]).map((status) => [causes(status), setsOff(status), anyone]),
  [guards, sweeps, role('Support')],
  [guards, line('hopfuse', 'shortfuse', 'stoatiletto', 'borealynx', 'cinderkid'), anyone],
  ...(['poison', 'marked', 'burn'] as Cue[]).map((cue) => [causes(cue), payoff(cue), anyone]),
  [line('kettlewren', 'filabee', 'halcyora', 'bellowhale', 'trumpetal'), role('Combat'), role('Combat')],
];
