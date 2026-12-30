import { and, eq } from 'drizzle-orm';
import type { BattleStep, DeepView, Depth, DepthView, FlagId, SleeperView, StartSleeperBody } from '@hollowtide/contracts';
import { defenceProfile } from '../../content/elements.js';
import { findIsland } from '../../content/islands.js';
import { findSleeper, SLEEPERS } from '../../content/sleepers.js';
import type { SleeperDef } from '../../content/sleepers/types.js';
import { spriteOf, speciesNamed } from '../../content/species.js';
import { titleName } from '../../content/titles.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { counters, players } from '../../db/schema.js';
import { buildSleeper } from '../../engine/enemies.js';
import { notFound, rejected } from '../../http/errors.js';
import { openBattle } from '../battle/service.js';
import type { Random } from '../gacha/odds.js';
import { loadSnapshot } from '../journal/snapshot.js';
import { battleSetup } from '../roster/creature.js';
import { teamAtHome } from '../roster/service.js';
import { FLAG_FROM, flagOf, GILDED_FROM, isLearned, progressOf, RESTLESS_KEY, RESTLESS_REWARD, restlessOf, type Progress, type Restless } from './progress.js';

const DEPTHS: Depth[] = [1, 2, 3];
const islandOf = ({ islandId }: SleeperDef) => findIsland(islandId)!;

function depthView(def: SleeperDef, depth: Depth, open: boolean, { depth: beaten, best }: Progress): DepthView {
  const { name, level, reward, again, title } = def.depths[depth];
  const state = depth <= beaten ? 'beaten' : open && depth === beaten + 1 ? 'open' : 'locked';
  return {
    depth, name, level, state, reward, again, best: best[depth] ?? null,
    lockedBy: state !== 'locked' ? null : open ? `Put it to sleep at ${def.depths[(depth - 1) as Depth].name} first` : `Finish ${islandOf(def).name} first`,
    brings: [
      ...(depth === 1 ? ['A dream that stays awake'] : []), `The title ${titleName(title)}`,
      ...(depth === FLAG_FROM ? [`${def.flag}, a flag for your team`] : depth === GILDED_FROM ? [`Gold thread for ${def.flag}`] : []),
    ],
  };
}
function sleeperView(def: SleeperDef, open: boolean, progress: Progress, joined: boolean): SleeperView {
  const { id, species: name, epithet, islandId, place, phases, notes, feats, before, after } = def;
  const species = speciesNamed(name);
  const known = progress.depth > 0;
  return {
    id, name, epithet, islandId, place, sprite: spriteOf(species), elements: species.elements, weakTo: defenceProfile(species.elements).weakTo, open, opensWith: open ? null : `Finish ${islandOf(def).name}`,
    story: known ? [...before, ...after] : before, tries: progress.tries, wins: progress.wins,
    // Later phases are a surprise once
    phases: phases.map(({ name: phase, text }, i) => (i === 0 || progress.seen.includes(`phase${i + 1}`) ? { name: phase, text } : { name: '?', text: 'Nobody has come back up to tell.' })),
    notes: notes.map((note) => ({ hint: note.hint, text: isLearned(note, progress) ? note.text : null })),
    depths: DEPTHS.map((depth) => depthView(def, depth, open, progress)),
    feats: feats.map(({ id: feat, name: title, text, reward }) => ({ id: feat, name: title, text, reward, done: progress.feats.includes(feat) })),
    familiar: { name: known ? def.familiar : null, sprite: known ? spriteOf(speciesNamed(def.familiar)) : null, joined },
  };
}
const restlessView = ({ id, depth, twist: { id: twistId, name, text }, week }: Restless, done: boolean): DeepView['restless'] =>
  ({ sleeperId: id, depth, twist: { id: twistId, name, text }, reward: RESTLESS_REWARD, done, endsAt: week.endsAt });

export async function deepView(db: Db | Tx, playerId: string): Promise<DeepView> {
  const [{ facts }, of, [player]] = [await loadSnapshot(db, playerId), await progressOf(db, playerId), await db.select({ flag: players.flag }).from(players).where(eq(players.id, playerId))];
  const restless = restlessOf(of);
  const [done] = restless ? await db.select().from(counters).where(and(eq(counters.playerId, playerId), eq(counters.key, RESTLESS_KEY), eq(counters.period, restless.week.id))) : [];
  return {
    sleepers: SLEEPERS.map((def) => sleeperView(def, facts.finished(def.islandId), of(def.id), facts.kin.some(({ name }) => name === def.familiar))),
    restless: restless && restlessView(restless, Boolean(done)), flags: SLEEPERS.flatMap(({ id }) => flagOf(of(id)) ?? []), flag: player!.flag?.id ?? null,
  };
}

export const startSleeper = (db: Db, random: Random, playerId: string, { sleeperId, depth, creatureIds, restless }: StartSleeperBody): Promise<BattleStep> => withPlayer(db, playerId, async (tx, player) => {
  const def = findSleeper(sleeperId);
  if (!def) throw notFound('Nothing by that name sleeps here');
  const [{ facts }, of] = [await loadSnapshot(tx, playerId), await progressOf(tx, playerId)];
  if (!facts.finished(def.islandId)) throw rejected('sleeper_locked', `Finish ${islandOf(def).name} first`);
  if (depth > of(sleeperId).depth + 1) throw rejected('depth_locked', 'Put it to sleep where it is less deep first');
  const turning = restless ? restlessOf(of) : null;
  if (restless && (turning?.id !== sleeperId || turning.depth !== depth)) throw rejected('not_restless', 'That one lies still this week');
  const team = await teamAtHome(tx, playerId, creatureIds);
  await tx.update(players).set({ loadout: creatureIds }).where(eq(players.id, playerId));
  const plan = { id: sleeperId, depth, twist: turning?.twist.id ?? null };
  return openBattle(tx, random, player, { mode: 'deep', team: team.map((row) => battleSetup(row)), foes: buildSleeper(plan), grade: 'boss', dive: { ...plan, restless: turning?.week.id ?? null } });
});

export const setFlag = (db: Db, playerId: string, id: FlagId | null): Promise<DeepView> => withPlayer(db, playerId, async (tx) => {
  const flag = id && flagOf((await progressOf(tx, playerId))(id));
  if (id && !flag) throw rejected('flag_not_earned', 'You have not earned that flag');
  await tx.update(players).set({ flag: flag && { id: flag.id, gilded: flag.gilded } }).where(eq(players.id, playerId));
  return deepView(tx, playerId);
});
