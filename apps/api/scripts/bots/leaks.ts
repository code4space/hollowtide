import type { AdventureView, AlmanacPage, AlmanacView, CreatureView } from '@hollowtide/contracts';

const SECRET_KEYS = /^(rng|seed|passwordHash|tokenHash|refreshToken|playerId|skillRanks|resolved|usedItems|outcomeRoll|stack|queue)$/;

// Anything a browser should never receive
export function findSecrets(value: unknown, trail = ''): string[] {
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, inner]) => [
    ...(SECRET_KEYS.test(key) ? [`${trail}.${key}`] : []),
    ...findSecrets(inner, Array.isArray(value) ? `${trail}[]` : `${trail}.${key}`),
  ]);
}

export function findSpoilers(view: AdventureView): string[] {
  return view.islands.flatMap(({ id, nodes }) => nodes
    .filter((node) => node.kind === 'unknown' && (node.foes || node.story.length || node.firstReward || node.bossRule || node.level !== null))
    .map((node) => `${id}/${node.id} is unknown but described`));
}

export const findNamedStrangers = ({ entries }: AlmanacView) =>
  entries.filter(({ state, species }) => (state === 'unknown') !== (species === null)).map(({ id }) => `almanac entry ${id} shows the wrong detail`);

export const findRiddlesSolved = ({ species, evolutions }: CreatureView) => evolutions.flatMap(({ needs, species: form, changes, ready }) => [
  ...needs.filter(({ known, target, progress, cost }) => !known && (target || progress || cost)).map(({ kind }) => `${species.name}: the ${kind} need is sent before it is known`),
  ...((form === null) !== (changes === null) || (ready && !form) ? [`${species.name}: a form is only half shown`] : []),
]);

export function findEarlyPages({ entry: { id, species }, familiarity: { level }, habitat, origin, gift, skills, secrets }: AlmanacPage): string[] {
  const opened = [[species, 1], [habitat, 1], [origin, 2], [skills, 2], [gift, 3], ...secrets.map(({ text, opensAt }) => [text, opensAt] as const)] as const;
  return opened.filter(([text, from]) => (text !== null) !== (level >= from)).map(([, from]) => `almanac page ${id} opens part ${from} at level ${level}`);
}
