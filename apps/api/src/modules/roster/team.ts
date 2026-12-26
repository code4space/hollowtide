import type { TeamBond, TeamGap, TeamView, WeatherId } from '@hollowtide/contracts';
import { unfolded, type SkillEffect } from '../../content/effects.js';
import { REACTIONS, type ReactionDef } from '../../content/reactions.js';
import { brings, likes, uses, type Cue } from '../../content/set-up.js';
import { knownSkills, oncePerKind, type Skilled } from '../../content/skills.js';
import { TRAITS } from '../../content/traits.js';
import { WEATHERS } from '../../content/weather.js';
import { teamBonuses } from '../../engine/setup.js';
import type { UnitSetup } from '../../engine/types.js';

const TRIGGERED = Object.values(REACTIONS);
export const CUES: Cue[] = [...TRIGGERED.map(({ status }) => status), 'marked'];

const namesOf = (members: UnitSetup[]) => members.map(({ name }) => name);
const abilityWith = (member: Skilled & { level: number }, test: (effect: SkillEffect) => boolean) => knownSkills(member).find(({ effects }) => unfolded(effects).some(test));
const causing = (team: UnitSetup[], cue: Cue) => team.filter((member) => brings(cue, member));
const has = (elements: UnitSetup['elements']) => (member: UnitSetup) => member.elements.some((element) => elements.includes(element));

export const listed = (names: string[]) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');

interface Hooks { gains: Partial<Record<Cue, { name: string; description: string }>>; weathers: WeatherId[] }
const hooksOf = oncePerKind((member): Hooks => {
  const trait = TRAITS[member.kit];
  return {
    gains: Object.fromEntries(CUES.flatMap((cue) => {
      const gain = abilityWith(member, uses(cue)) ?? (likes(cue, trait.rules) ? trait : null);
      return gain ? [[cue, { name: gain.name, description: gain.description }]] : [];
    })),
    weathers: (Object.keys(WEATHERS) as WeatherId[]).filter((id) => abilityWith(member, (effect) => effect.kind === 'weather' && effect.id === id)),
  };
});
// The ability or trait that makes more of it
export const gainOf = (cue: Cue, member: UnitSetup) => hooksOf(member).gains[cue] ?? null;
export const callsFor = (id: WeatherId, member: UnitSetup) => hooksOf(member).weathers.includes(id);

const reactionBond = (team: UnitSetup[], { id, name, status, trigger }: ReactionDef): TeamBond[] => {
  const [from, to] = [causing(team, status), team.filter(has([trigger]))];
  return from.length && to.length ? [{ id, kind: 'reaction', icon: id, name, from: namesOf(from), to: namesOf(to), status }] : [];
};
const weatherBond = (team: UnitSetup[], id: WeatherId): TeamBond[] => {
  const from = team.filter((member) => callsFor(id, member));
  const { name, elements } = WEATHERS[id];
  return from.length ? [{ id, kind: 'weather', icon: id, name, from: namesOf(from), to: namesOf(team.filter(has(elements))), status: null }] : [];
};
const gainBonds = (team: UnitSetup[], cue: Cue): TeamBond[] => {
  const from = namesOf(causing(team, cue));
  return from.length === 0 ? [] : team.flatMap((member) => {
    const gain = gainOf(cue, member);
    return gain ? [{ id: `${cue}-${member.creatureId}`, kind: 'gain' as const, icon: cue, name: gain.name, from, to: [member.name], status: cue }] : [];
  });
};

// A status that nobody here can set off
function gapOf(team: UnitSetup[]): TeamGap | null {
  for (const { id, name, status, trigger } of TRIGGERED) {
    const [from] = causing(team, status);
    if (from && !team.some(has([trigger]))) return { reaction: name, icon: id, status, from: from.name, element: trigger };
  }
  return null;
}

export const teamView = (team: UnitSetup[]): TeamView => ({
  bonuses: teamBonuses(team).labels,
  bonds: [
    ...TRIGGERED.flatMap((reaction) => reactionBond(team, reaction)),
    ...(Object.keys(WEATHERS) as WeatherId[]).flatMap((id) => weatherBond(team, id)),
    ...CUES.flatMap((cue) => gainBonds(team, cue)),
  ],
  gap: gapOf(team),
});
