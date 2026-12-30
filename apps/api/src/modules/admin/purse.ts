import { eq } from 'drizzle-orm';
import type { Resource } from '@hollowtide/contracts';
import type { ExperienceBody, ResourcesBody } from '@hollowtide/contracts/admin';
import { trainerExpToNext } from '../../content/economy.js';
import { players } from '../../db/schema.js';
import { LABELS, post, readBalances, type Amounts } from '../../economy/ledger.js';
import { rejected } from '../../http/errors.js';
import { act, changed, requireChange, type Office } from './act.js';
import type { Acting } from './audit.js';

const list = new Intl.ListFormat('en-GB');
const words = (amounts: [Resource, number][]) => list.format(amounts.map(([resource, amount]) => `${Math.abs(amount)} ${LABELS[resource]}`));

export const changeResources = (office: Office, admin: Acting, playerId: string, body: ResourcesBody) => act(office, admin, playerId, body, 'resources', async (tx, player) => {
  const entries = (Object.entries(body.changes) as [Resource, number][]).filter(([, delta]) => delta !== 0);
  const before = await readBalances(tx, playerId);
  for (const [resource, delta] of entries) {
    if (before[resource] + delta < 0) throw rejected('not_enough', `${player.username} has only ${before[resource]} ${LABELS[resource]}`);
  }
  const changes = requireChange(changed(entries.map(([resource, delta]) => [LABELS[resource], before[resource], before[resource] + delta])));
  await post(tx, playerId, Object.fromEntries(entries) as Amounts, 'office', `office:${body.requestId}`);
  const [given, taken] = [entries.filter(([, delta]) => delta > 0), entries.filter(([, delta]) => delta < 0)];
  const parts = [given.length ? `Gave ${words(given)}` : '', taken.length ? `took ${words(taken)}` : ''].filter(Boolean).join(', ');
  return { summary: parts.charAt(0).toUpperCase() + parts.slice(1), changes, news: given.length ? `The harbour office sends you ${words(given)}` : undefined };
});

export const setExperience = (office: Office, admin: Acting, playerId: string, body: ExperienceBody) => act(office, admin, playerId, body, 'experience', async (tx, player) => {
  const needed = trainerExpToNext(body.level);
  if (body.exp >= needed) throw rejected('too_much_exp', `Level ${body.level} ends at ${needed} experience`);
  const changes = requireChange(changed([['Level', player.trainerLevel, body.level], ['Experience', player.trainerExp, body.exp]]));
  await tx.update(players).set({ trainerLevel: body.level, trainerExp: body.exp }).where(eq(players.id, playerId));
  return { summary: `Set level ${body.level} with ${body.exp} experience`, changes, news: body.level > player.trainerLevel ? `The harbour office made you level ${body.level}` : undefined };
});
