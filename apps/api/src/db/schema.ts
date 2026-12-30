import { sql } from 'drizzle-orm';
import { bigserial, boolean, check, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { START_RATING } from '../content/duels.js';
import type { CareLog } from '../content/affinity.js';
import type { Memories } from '../content/memories.js';
import type { AdminAction, AdminRole, AuditChange } from '@hollowtide/contracts/admin';
import type { AccountStatus, ApproachView, BattleRewards, CommandId, Depth, DuelEnding, DuelKind, Element, Feature, FlagId, Look, Origin, PlaceId, PracticeId, ProgramId, Resource, SleeperId, SoloMode, TemperamentId, TwistId, Wind } from '@hollowtide/contracts';
import type { BattleState, Side } from '../engine/types.js';

const moment = (name: string) => timestamp(name, { withTimezone: true });
const owner = () => uuid('player_id').notNull().references(() => players.id, { onDelete: 'cascade' });

export const players = pgTable('players', {
  id: uuid().primaryKey().defaultRandom(),
  username: text().notNull(),
  passwordHash: text('password_hash').notNull(),
  trainerLevel: integer('trainer_level').notNull().default(1),
  trainerExp: integer('trainer_exp').notNull().default(0),
  drawsSinceRare: integer('draws_since_rare').notNull().default(0),
  starterTaken: boolean('starter_taken').notNull().default(false),
  loadout: jsonb().$type<string[]>().notNull().default([]),
  wins: integer().notNull().default(0),
  losses: integer().notNull().default(0),
  titleId: text('title_id'),
  towerBest: integer('tower_best').notNull().default(0),
  rating: integer().notNull().default(START_RATING),
  duelsWon: integer('duels_won').notNull().default(0),
  duelsLost: integer('duels_lost').notNull().default(0),
  // Steps of the guide behind the player
  journeyStep: integer('journey_step').notNull().default(0),
  // Commands taken into battle. Empty means the usual ones
  commands: text().array().$type<CommandId[]>().notNull().default([]),
  practised: text().array().$type<PracticeId[]>().notNull().default([]),
  // Flown above the team
  flag: jsonb().$type<{ id: FlagId; gilded: boolean }>(),
  // Hollow where the player stands, and what the lens there points at
  place: text().$type<PlaceId>().notNull().default('glade'),
  lens: text().$type<Element>(),
  millLevel: integer('mill_level').notNull().default(1),
  // Opened by an administrator, whatever the guide says
  granted: text().array().$type<Feature[]>().notNull().default([]),
  status: text().$type<AccountStatus>().notNull().default('active'),
  // Null means until somebody lifts it
  statusUntil: moment('status_until'),
  // The player reads this
  statusNote: text('status_note'),
  // Raised to end every session at once
  sessionEpoch: integer('session_epoch').notNull().default(0),
  codesSaved: boolean('codes_saved').notNull().default(false),
  lastLoginAt: moment('last_login_at'),
  lastSeenAt: moment('last_seen_at'),
  createdAt: moment('created_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('players_username_unique').on(sql`lower(${t.username})`)]);

export const sessions = pgTable('sessions', {
  id: uuid().primaryKey().defaultRandom(),
  playerId: owner(),
  family: uuid().notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: moment('expires_at').notNull(),
  usedAt: moment('used_at'),
}, (t) => [index('sessions_family_idx').on(t.family), index('sessions_player_idx').on(t.playerId)]);

// Ways back into an account without a password, as hashes
export const recoveryCodes = pgTable('recovery_codes', {
  id: uuid().primaryKey().defaultRandom(),
  playerId: owner(),
  // The player's own set, or one from an administrator
  kind: text().$type<'own' | 'office'>().notNull(),
  codeHash: text('code_hash').notNull(),
  expiresAt: moment('expires_at'),
  usedAt: moment('used_at'),
  createdAt: moment('created_at').notNull().defaultNow(),
}, (t) => [index('recovery_codes_player_idx').on(t.playerId)]);

export const balances = pgTable('balances', {
  playerId: owner(),
  resource: text().$type<Resource>().notNull(),
  amount: integer().notNull().default(0),
}, (t) => [primaryKey({ columns: [t.playerId, t.resource] }), check('balances_not_negative', sql`${t.amount} >= 0`)]);

export const ledger = pgTable('ledger', {
  id: bigserial({ mode: 'number' }).primaryKey(),
  playerId: owner(),
  resource: text().$type<Resource>().notNull(),
  delta: integer().notNull(),
  source: text().notNull(),
  key: text().notNull(),
  createdAt: moment('created_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('ledger_once').on(t.playerId, t.key, t.resource)]);

export type Trials = Record<string, { tries: number; passed: boolean }>;
export const creatures = pgTable('creatures', {
  id: uuid().primaryKey().defaultRandom(),
  playerId: owner(),
  speciesId: integer('species_id').notNull(),
  level: integer().notNull().default(1),
  exp: integer().notNull().default(0),
  star: integer().notNull().default(1),
  temperament: text().$type<TemperamentId>().notNull(),
  roleSkillRank: integer('role_skill_rank').notNull().default(1),
  elementSkillRank: integer('element_skill_rank').notNull().default(1),
  signatureSkillRank: integer('signature_skill_rank').notNull().default(1),
  // What it did beside the player
  memories: jsonb().$type<Memories>().notNull().default({}),
  affinity: integer().notNull().default(0),
  care: jsonb().$type<CareLog>().notNull().default({}),
  look: jsonb().$type<Partial<Look>>().notNull().default({}),
  // Null for everybody who came young, and from before it was written down
  origin: text().$type<Origin>(),
  // By the form it would become
  trials: jsonb().$type<Trials>().notNull().default({}),
  caughtAt: moment('caught_at').notNull().defaultNow(),
  exiledAt: moment('exiled_at'),
}, (t) => [
  index('creatures_owner_idx').on(t.playerId).where(sql`${t.exiledAt} is null`),
  check('creatures_star_range', sql`${t.star} between 1 and 5`),
  check('creatures_level_cap', sql`${t.level} between 1 and ${t.star} * 30`),
  check('creatures_affinity_not_negative', sql`${t.affinity} >= 0`),
]);

export const encounters = pgTable('encounters', {
  id: uuid().primaryKey().defaultRandom(),
  playerId: owner(),
  speciesId: integer('species_id').notNull(),
  failedThrows: integer('failed_throws').notNull().default(0),
  // Its bait is spent, and it waits for the touches
  approach: jsonb().$type<ApproachView>(),
  trail: boolean().notNull().default(false),
  favoured: boolean().notNull().default(false),
  place: text().$type<PlaceId>().notNull().default('glade'),
  // Level of somebody who came as a later form
  grownLevel: integer('grown_level'),
  // Two under the water, until one is called
  shadows: integer().array(),
  // Waiting ones came with an old party
  status: text().$type<'open' | 'waiting' | 'caught' | 'skipped' | 'escaped'>().notNull().default('open'),
  createdAt: moment('created_at').notNull().defaultNow(),
}, (t) => [index('encounters_seen_idx').on(t.playerId, t.speciesId), uniqueIndex('encounters_one_open').on(t.playerId).where(sql`${t.status} = 'open'`)]);

// Kinds that got away, until one is caught
export const trails = pgTable('trails', {
  playerId: owner(),
  speciesId: integer('species_id').notNull(),
  escapes: integer().notNull().default(1),
}, (t) => [primaryKey({ columns: [t.playerId, t.speciesId] })]);

// What a player knows of a whole line, by its youngest form
export const families = pgTable('families', {
  playerId: owner(),
  family: integer().notNull(),
  echoes: integer().notNull().default(0),
  // Never goes down
  earned: integer().notNull().default(0),
}, (t) => [primaryKey({ columns: [t.playerId, t.family] }), check('families_echoes_not_negative', sql`${t.echoes} >= 0`)]);

// Who works at the mill, and who did
export const shifts = pgTable('shifts', {
  id: uuid().primaryKey().defaultRandom(),
  playerId: owner(),
  creatureId: uuid('creature_id').notNull().references(() => creatures.id, { onDelete: 'cascade' }),
  program: text().$type<ProgramId>().notNull(),
  hours: integer().notNull(),
  startedAt: moment('started_at').notNull().defaultNow(),
  endsAt: moment('ends_at').notNull(),
  status: text().$type<'active' | 'done' | 'called'>().notNull().default('active'),
}, (t) => [index('shifts_player_idx').on(t.playerId), uniqueIndex('shifts_one_active').on(t.creatureId).where(sql`${t.status} = 'active'`)]);

// Teams kept under a name
export const lineups = pgTable('lineups', {
  playerId: owner(),
  slot: integer().notNull(),
  name: text().notNull(),
  creatureIds: uuid('creature_ids').array().notNull(),
}, (t) => [primaryKey({ columns: [t.playerId, t.slot] }), check('lineups_slot_range', sql`${t.slot} between 1 and 6`)]);

export interface ExpeditionMember { creatureId: string; health: number }
// Each island uses only what its rule needs
export interface Travel { heat?: number; wind?: Wind; walked?: string[]; knackSpent?: boolean }
export const expeditions = pgTable('expeditions', {
  id: uuid().primaryKey().defaultRandom(),
  playerId: owner(),
  islandId: text('island_id').notNull(),
  nodeId: text('node_id'),
  resolved: boolean().notNull().default(true),
  team: jsonb().$type<ExpeditionMember[]>().notNull(),
  travel: jsonb().$type<Travel>().notNull().default({}),
  status: text().$type<'active' | 'finished' | 'failed' | 'left'>().notNull().default('active'),
  createdAt: moment('created_at').notNull().defaultNow(),
  updatedAt: moment('updated_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('expeditions_one_active').on(t.playerId).where(sql`${t.status} = 'active'`)]);

export const islandProgress = pgTable('island_progress', {
  playerId: owner(),
  islandId: text('island_id').notNull(),
  cleared: text().array().notNull(),
  revealed: text().array().notNull(),
  completed: boolean().notNull().default(false),
}, (t) => [primaryKey({ columns: [t.playerId, t.islandId] })]);

// What is known of each great beast under the islands
export const sleeperProgress = pgTable('sleeper_progress', {
  playerId: owner(),
  sleeperId: text('sleeper_id').$type<SleeperId>().notNull(),
  // Deepest win so far, none yet is zero
  depth: integer().notNull().default(0),
  tries: integer().notNull().default(0),
  wins: integer().notNull().default(0),
  // Seen or done at least once, which opens notes
  seen: text().array().notNull().default([]),
  feats: text().array().notNull().default([]),
  // Fewest rounds of a win at each depth
  best: jsonb().$type<Partial<Record<Depth, number>>>().notNull().default({}),
}, (t) => [primaryKey({ columns: [t.playerId, t.sleeperId] }), check('sleeper_progress_depth_range', sql`${t.depth} between 0 and 3`)]);

// Restless is the week it was chosen for
export interface Dive { id: SleeperId; depth: Depth; twist: TwistId | null; restless: string | null }
// Who stands before what it could become
export interface Trial { creatureId: string; target: number }
export const towerRuns = pgTable('tower_runs', {
  id: uuid().primaryKey().defaultRandom(),
  playerId: owner(),
  season: text().notNull(),
  // Next floor to fight
  floor: integer().notNull(),
  startFloor: integer('start_floor').notNull(),
  rounds: integer().notNull().default(0),
  team: jsonb().$type<ExpeditionMember[]>().notNull(),
  boons: text().array().notNull(),
  offers: text().array().notNull(),
  status: text().$type<'active' | 'ended'>().notNull().default('active'),
  createdAt: moment('created_at').notNull().defaultNow(),
  updatedAt: moment('updated_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('tower_runs_one_active').on(t.playerId).where(sql`${t.status} = 'active'`)]);

export const towerRecords = pgTable('tower_records', {
  playerId: owner(),
  season: text().notNull(),
  floor: integer().notNull(),
  rounds: integer().notNull(),
  speciesId: integer('species_id').notNull(),
  reachedAt: moment('reached_at').notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.playerId, t.season] }), index('tower_records_board_idx').on(t.season, t.floor.desc(), t.rounds, t.reachedAt)]);

// Period is empty for lifetime counts
export const counters = pgTable('counters', {
  playerId: owner(),
  key: text().notNull(),
  period: text().notNull().default(''),
  value: integer().notNull().default(0),
}, (t) => [primaryKey({ columns: [t.playerId, t.key, t.period] })]);

export const goalClaims = pgTable('goal_claims', {
  playerId: owner(),
  goalId: text('goal_id').notNull(),
  period: text().notNull().default(''),
  claimedAt: moment('claimed_at').notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.playerId, t.goalId, t.period] })]);

export const battles = pgTable('battles', {
  id: uuid().primaryKey().defaultRandom(),
  playerId: owner(),
  mode: text().$type<SoloMode>().notNull(),
  state: jsonb().$type<BattleState>().notNull(),
  version: integer().notNull().default(0),
  wagerId: uuid('wager_id'),
  expeditionId: uuid('expedition_id').references(() => expeditions.id),
  towerRunId: uuid('tower_run_id').references(() => towerRuns.id),
  islandId: text('island_id'),
  lesson: text().$type<PracticeId>(),
  dive: jsonb().$type<Dive>(),
  trial: jsonb().$type<Trial>(),
  status: text().$type<'active' | 'won' | 'lost'>().notNull().default('active'),
  rewards: jsonb().$type<BattleRewards>(),
  createdAt: moment('created_at').notNull().defaultNow(),
  updatedAt: moment('updated_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('battles_one_active').on(t.playerId).where(sql`${t.status} = 'active'`)]);

export const friendships = pgTable('friendships', {
  id: uuid().primaryKey().defaultRandom(),
  senderId: uuid('sender_id').notNull().references(() => players.id, { onDelete: 'cascade' }),
  receiverId: uuid('receiver_id').notNull().references(() => players.id, { onDelete: 'cascade' }),
  accepted: boolean().notNull().default(false),
  createdAt: moment('created_at').notNull().defaultNow(),
}, (t) => [
  uniqueIndex('friendships_one_per_pair').on(sql`least(${t.senderId}, ${t.receiverId})`, sql`greatest(${t.senderId}, ${t.receiverId})`),
  index('friendships_sender_idx').on(t.senderId), index('friendships_receiver_idx').on(t.receiverId),
  check('friendships_not_alone', sql`${t.senderId} <> ${t.receiverId}`),
]);

export const duels = pgTable('duels', {
  id: uuid().primaryKey().defaultRandom(),
  kind: text().$type<DuelKind>().notNull(),
  // Whether rating and prizes are at stake
  counted: boolean().notNull(),
  state: jsonb().$type<BattleState>().notNull(),
  version: integer().notNull().default(0),
  ending: text().$type<DuelEnding>(),
  turnEndsAt: moment('turn_ends_at').notNull(),
  createdAt: moment('created_at').notNull().defaultNow(),
  updatedAt: moment('updated_at').notNull().defaultNow(),
}, (t) => [index('duels_running_idx').on(t.id).where(sql`${t.ending} is null`)]);

export const duelSeats = pgTable('duel_seats', {
  duelId: uuid('duel_id').notNull().references(() => duels.id, { onDelete: 'cascade' }),
  side: integer().$type<Side>().notNull(),
  playerId: owner(),
  active: boolean().notNull().default(true),
  // Turns missed in a row
  misses: integer().notNull().default(0),
  ratingChange: integer('rating_change').notNull().default(0),
  rewards: jsonb().$type<BattleRewards>(),
}, (t) => [
  primaryKey({ columns: [t.duelId, t.side] }), index('duel_seats_player_idx').on(t.playerId),
  uniqueIndex('duel_seats_one_active').on(t.playerId).where(sql`${t.active}`),
]);

// One open invite per host
export const duelInvites = pgTable('duel_invites', {
  id: uuid().primaryKey().defaultRandom(),
  hostId: uuid('host_id').notNull().unique().references(() => players.id, { onDelete: 'cascade' }),
  // Null lets anyone with the code join
  guestId: uuid('guest_id').references(() => players.id, { onDelete: 'cascade' }),
  code: text().notNull().unique(),
  species: integer().array().notNull(),
  expiresAt: moment('expires_at').notNull(),
}, (t) => [index('duel_invites_guest_idx').on(t.guestId)]);

// Never players, so no player can become one
export const admins = pgTable('admins', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  role: text().$type<AdminRole>().notNull(),
  // Null until the setup code was used
  passwordHash: text('password_hash'),
  setupHash: text('setup_hash').unique(),
  setupExpiresAt: moment('setup_expires_at'),
  active: boolean().notNull().default(true),
  lastLoginAt: moment('last_login_at'),
  createdAt: moment('created_at').notNull().defaultNow(),
}, (t) => [uniqueIndex('admins_name_unique').on(sql`lower(${t.name})`)]);

export const adminSessions = pgTable('admin_sessions', {
  id: uuid().primaryKey().defaultRandom(),
  adminId: uuid('admin_id').notNull().references(() => admins.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  usedAt: moment('used_at').notNull().defaultNow(),
  expiresAt: moment('expires_at').notNull(),
}, (t) => [index('admin_sessions_admin_idx').on(t.adminId)]);

// Names are copied, so a line outlives both accounts. A trigger refuses changes
export const auditLog = pgTable('audit_log', {
  id: bigserial({ mode: 'number' }).primaryKey(),
  // Stops a repeated request
  requestId: uuid('request_id').notNull().unique().defaultRandom(),
  adminId: uuid('admin_id'),
  adminName: text('admin_name').notNull(),
  playerId: uuid('player_id'),
  playerName: text('player_name'),
  action: text().$type<AdminAction>().notNull(),
  summary: text().notNull(),
  changes: jsonb().$type<AuditChange[]>().notNull().default([]),
  reason: text().notNull().default(''),
  address: text(),
  createdAt: moment('created_at').notNull().defaultNow(),
}, (t) => [index('audit_log_player_idx').on(t.playerId, t.id.desc()), index('audit_log_admin_idx').on(t.adminId, t.id.desc())]);

// Every row of a player's progress, kept before it was wiped or replaced
export const playerBackups = pgTable('player_backups', {
  id: uuid().primaryKey().defaultRandom(),
  playerId: owner(),
  adminName: text('admin_name').notNull(),
  reason: text().notNull(),
  level: integer().notNull(),
  familiars: integer().notNull(),
  data: jsonb().$type<Record<string, Record<string, unknown>[]>>().notNull(),
  createdAt: moment('created_at').notNull().defaultNow(),
}, (t) => [index('player_backups_player_idx').on(t.playerId)]);

export type AdminRow = typeof admins.$inferSelect;
export type AuditRow = typeof auditLog.$inferSelect;
export type PlayerRow = typeof players.$inferSelect;
export type CreatureRow = typeof creatures.$inferSelect;
export type EncounterRow = typeof encounters.$inferSelect;
export type BattleRow = typeof battles.$inferSelect;
export type DuelRow = typeof duels.$inferSelect;
export type ShiftRow = typeof shifts.$inferSelect;
export type LineupRow = typeof lineups.$inferSelect;
export type DuelSeatRow = typeof duelSeats.$inferSelect;
export type ExpeditionRow = typeof expeditions.$inferSelect;
export type TowerRunRow = typeof towerRuns.$inferSelect;
export type IslandProgressRow = typeof islandProgress.$inferSelect;
export type SleeperProgressRow = typeof sleeperProgress.$inferSelect;
