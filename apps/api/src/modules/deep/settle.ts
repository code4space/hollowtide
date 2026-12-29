import { eq } from 'drizzle-orm';
import type { DeepRewards } from '@hollowtide/contracts';
import { AMBER_FINDS } from '../../content/amber.js';
import { getSleeper } from '../../content/sleepers.js';
import type { SleeperDef } from '../../content/sleepers/types.js';
import { speciesNamed } from '../../content/species.js';
import { titleName } from '../../content/titles.js';
import type { Tx } from '../../db/client.js';
import { players, type Dive, type PlayerRow } from '../../db/schema.js';
import { combined, grantReward, type Amounts } from '../../economy/ledger.js';
import { lessonOf } from '../../engine/sleepers/index.js';
import type { BattleState } from '../../engine/types.js';
import { count, onceToday } from '../journal/counters.js';
import { addCreature } from '../roster/join.js';
import { viewOf } from '../roster/service.js';
import { findProgress, flagOf, isLearned, RESTLESS_KEY, RESTLESS_REWARD, saveProgress, type Progress } from './progress.js';

// What cost the team most, and what helps against it
function adviceOn({ moves }: SleeperDef, state: BattleState): DeepRewards['advice'] {
  const { toll } = state.sleeper!;
  const lesson = lessonOf(state);
  if (lesson) return { name: moves[lesson.move]!.skill.name, share: null, text: lesson.text };
  const [worst] = Object.entries(toll).sort(([, a], [, b]) => b - a);
  if (!worst) return null;
  const all = Object.values(toll).reduce((sum, amount) => sum + amount, 0);
  const { skill, answer } = moves[worst[0]]!;
  return { name: skill.name, share: Math.round((100 * worst[1]) / all), text: answer };
}
const union = (known: string[], more: string[]) => [...new Set([...known, ...more])];

function after(before: Progress, def: SleeperDef, { depth }: Dive, state: BattleState): Progress {
  const won = state.winner === 0;
  const quickest = Math.min(before.best[depth] ?? Infinity, state.round);
  return {
    ...before, tries: before.tries + 1, wins: before.wins + Number(won), depth: won ? Math.max(before.depth, depth) : before.depth,
    seen: union(before.seen, [...Object.keys(state.sleeper!.done), ...(won ? ['won'] : [])]),
    feats: won ? union(before.feats, def.feats.filter(({ met }) => met(state)).map(({ id }) => id)) : before.feats,
    best: won ? { ...before.best, [depth]: quickest } : before.best,
  };
}

export async function settleSleeper(tx: Tx, player: PlayerRow, dive: Dive, battleId: string, state: BattleState): Promise<{ balances: Amounts; deep: DeepRewards }> {
  const def = getSleeper(dive.id);
  const before = await findProgress(tx, player.id, dive.id);
  const now = after(before, def, dive, state);
  await saveProgress(tx, player.id, now);
  const learned = def.notes.filter((note) => isLearned(note, now) && !isLearned(note, before)).map(({ text }) => text);
  const nothing: DeepRewards = { sleeperId: dive.id, depth: dive.depth, first: false, familiar: null, title: null, flag: null, feats: [], learned, advice: null };
  if (state.winner !== 0) return { balances: {}, deep: { ...nothing, advice: adviceOn(def, state) } };

  const first = now.depth > before.depth;
  await count(tx, player.id, { sleepersBeaten: 1, [AMBER_FINDS.depth]: Number(first) });
  const { reward, again, title } = def.depths[dive.depth];
  const feats = def.feats.filter(({ id }) => now.feats.includes(id) && !before.feats.includes(id));
  let balances: Amounts = {};
  const pay = async (amounts: Amounts, key: string) => { if (await grantReward(tx, player.id, amounts, 'deep', key)) balances = combined(balances, amounts); };
  await (first ? pay(reward, `deep:${dive.id}:${dive.depth}`) : pay(again, `deep:again:${battleId}`));
  for (const { id, reward: extra } of feats) await pay(extra, `deep:feat:${id}`);
  if (dive.restless && await onceToday(tx, player.id, RESTLESS_KEY, dive.restless)) await pay(RESTLESS_REWARD, `deep:${dive.restless}`);

  const joins = first && dive.depth === 1 ? await addCreature(tx, player.id, speciesNamed(def.familiar).id, `deep:${dive.id}`) : null;
  const flag = first ? flagOf(now) : null;
  // A first flag goes up by itself, and gold thread shows at once
  if (flag && (!player.flag || player.flag.id === flag.id)) await tx.update(players).set({ flag: { id: flag.id, gilded: flag.gilded } }).where(eq(players.id, player.id));
  return { balances, deep: { ...nothing, first, familiar: joins && await viewOf(tx, joins.creature), title: first ? titleName(title) : null, flag, feats: feats.map(({ name }) => name) } };
}
