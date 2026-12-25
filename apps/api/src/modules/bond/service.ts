import { eq } from 'drizzle-orm';
import type { CareAct, CareBody, CareResult, CompanionView, Look } from '@hollowtide/contracts';
import { AFFINITY, RANKS, rankOf } from '../../content/affinity.js';
import { companionOf } from '../../content/companions.js';
import { getSpecies } from '../../content/species.js';
import { eventOf } from '../../content/tides.js';
import { isFood } from '../../content/treats.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { creatures, type CreatureRow } from '../../db/schema.js';
import { readBalances, spend } from '../../economy/ledger.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import { hasFeature, requireFeature } from '../guide/progress.js';
import { dayOf } from '../journal/calendar.js';
import { careKey, count } from '../journal/counters.js';
import { ownedCreature, viewOf } from '../roster/service.js';
import { countRank, grown, type Growth } from './grow.js';
import { moodOf, wishesOf } from './mood.js';
import { reactTo } from './react.js';
import { bondStep, companionView, errandView, LOOK_OPENS, sceneViews, todaysCare } from './view.js';

const speciesName = ({ speciesId }: CreatureRow) => getSpecies(speciesId).name;
const companionFor = ({ speciesId }: CreatureRow) => companionOf(getSpecies(speciesId));

async function viewFor(db: Db | Tx, row: CreatureRow): Promise<CompanionView> {
  return companionView(row, await viewOf(db, row), { wishing: await hasFeature(db, row.playerId, 'bonds') });
}
export const readCompanion = async (db: Db, playerId: string, id: string): Promise<CompanionView> => viewFor(db, await ownedCreature(db, playerId, id));

export async function keepBond(tx: Tx, row: CreatureRow, { values }: Pick<Growth, 'values'>, more: Partial<CreatureRow> = {}): Promise<CreatureRow> {
  const [saved] = await tx.update(creatures).set({ ...values, ...more }).where(eq(creatures.id, row.id)).returning();
  await countRank(tx, row.playerId, row.affinity, values.affinity);
  return saved!;
}

const TAKES: Partial<Record<CareAct, 'food' | 'gift'>> = { feed: 'food', gift: 'gift' };
function requireItem({ act, item }: CareBody) {
  const wanted = TAKES[act];
  if (wanted && !item) throw rejected('item_needed', wanted === 'food' ? 'Choose something to eat' : 'Choose something to give');
  if (item && (!wanted || (wanted === 'food') !== isFood(item))) throw rejected('wrong_item', 'That does not go with this');
}
// Taught later in the guide
const LATER: CareAct[] = ['gift', 'practise'];

export const care = (db: Db, playerId: string, id: string, body: CareBody): Promise<CareResult> => withPlayer(db, playerId, async (tx) => {
  const row = await ownedCreature(tx, playerId, id);
  requireItem(body);
  const { act, item } = body;
  if (LATER.includes(act)) await requireFeature(tx, playerId, 'bonds');
  const now = new Date();
  const day = dayOf(now);
  const log = todaysCare(row.care, now);
  if (item) await spend(tx, playerId, item, 1, 'care', `care:${id}:${act}:${log.acts?.[act] ?? 0}`);
  const companion = companionFor(row);
  const [wishing, tides] = [await hasFeature(tx, playerId, 'bonds'), await hasFeature(tx, playerId, 'tides')];
  const reaction = reactTo({
    act, item, companion, affinity: row.affinity, care: log, mood: moodOf(row, companion, now),
    wishes: wishing ? wishesOf(id, companion, day) : [], favours: tides ? eventOf(day).favours : [],
  });
  const growth = grown(row, reaction.gained, reaction.care);
  const saved = await keepBond(tx, row, growth);
  await count(tx, playerId, { cared: reaction.gained ? 1 : 0, wishesGranted: reaction.wish ? 1 : 0, [careKey(act)]: 1 });
  const { outcome, text, gained, wish, learned } = reaction;
  return {
    companion: await viewFor(tx, saved), balances: await readBalances(tx, playerId), act, outcome, text, gained, wish, learned,
    rankUp: growth.reached === null ? null : bondStep(growth.reached, saved.affinity, companion),
  };
});

export const wear = (db: Db, playerId: string, id: string, look: Partial<Look>): Promise<CompanionView> => withPlayer(db, playerId, async (tx) => {
  const row = await ownedCreature(tx, playerId, id);
  const early = (Object.keys(look) as (keyof Look)[]).find((part) => rankOf(row.affinity) < LOOK_OPENS[part]);
  if (early) throw rejected('look_locked', `${speciesName(row)} shares that once you are ${RANKS[LOOK_OPENS[early]]!.name}`);
  const [saved] = await tx.update(creatures).set({ look: { ...row.look, ...look } }).where(eq(creatures.id, id)).returning();
  return viewFor(tx, saved!);
});

export const watchScene = (db: Db, playerId: string, id: string, scene: string): Promise<CompanionView> => withPlayer(db, playerId, async (tx) => {
  const row = await ownedCreature(tx, playerId, id);
  const found = sceneViews(row, companionFor(row)).find((view) => view.id === scene);
  if (!found) throw notFound('There is no such moment');
  if (!found.lines) throw rejected('scene_locked', `That moment comes once you are ${RANKS[found.opensAt]!.name}`);
  if (found.seen) return viewFor(tx, row);
  return viewFor(tx, await keepBond(tx, row, grown(row, AFFINITY.scene, { ...row.care, scenes: [...(row.care.scenes ?? []), scene] })));
});

export const finishErrand = (db: Db, playerId: string, id: string): Promise<CompanionView> => withPlayer(db, playerId, async (tx) => {
  const row = await ownedCreature(tx, playerId, id);
  const errand = errandView(row, companionFor(row));
  if (!errand) throw rejected('no_errand', `${speciesName(row)} has not asked you for anything yet`);
  if (errand.state === 'done') throw conflict('errand_done', 'That is already done');
  if (errand.state === 'active') throw rejected('errand_not_finished', 'That is not finished yet');
  await count(tx, playerId, { errandsDone: 1 });
  return viewFor(tx, await keepBond(tx, row, grown(row, AFFINITY.errand, { ...row.care, errand: { ...row.care.errand!, done: true } })));
});
