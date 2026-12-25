import { z } from 'zod';
import { CODE_PATTERN, DUEL_TEAM } from '../content/duels.js';
import { TEAM_SIZE } from '../content/economy.js';
import type {
  AddFriendBody, BattleActionBody, CareBody, ChooseBoonBody, ChooseOptionBody, ChooseStarterBody, ClaimBody, ClaimMilestoneBody, Credentials, DrawBody, DuelTeamBody, EvolveBody, InviteToDuelBody, JoinDuelBody, LandmarkBody, LoadoutBody, LookBody, MoveExpeditionBody, SceneBody, StartBattleBody,
  StartExpeditionBody, StartTowerBody, SwapBody, ThrowBody, TitleBody, UpgradeSkillBody,
} from '@hollowtide/contracts';

const id = z.uuid();
const username = z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, 'Use 3 to 20 letters, numbers or underscores');
const contentId = z.string().regex(/^[a-z]{1,20}$/);
const unitId = z.string().regex(/^[ab][0-2]$/);

export const registerSchema = z.strictObject({
  username,
  password: z.string().min(8, 'Use at least 8 characters').refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long'),
}) satisfies z.ZodType<Credentials>;
export const loginSchema = z.strictObject({ username, password: z.string().min(1).max(200) }) satisfies z.ZodType<Credentials>;
export const starterSchema = z.strictObject({ speciesId: z.int().positive() }) satisfies z.ZodType<ChooseStarterBody>;
export const drawSchema = z.strictObject({ currentEncounterId: id.nullable(), party: z.boolean().optional() }) satisfies z.ZodType<DrawBody>;
export const throwSchema = z.strictObject({ encounterId: id, charm: z.enum(['reed', 'shell', 'pearl', 'moon']), failedThrows: z.int().min(0).optional() }) satisfies z.ZodType<ThrowBody>;
export const evolveSchema = z.strictObject({ targetSpeciesId: z.int().positive() }) satisfies z.ZodType<EvolveBody>;
export const upgradeSkillSchema = z.strictObject({ skillId: z.string().max(40) }) satisfies z.ZodType<UpgradeSkillBody>;
export const loadoutSchema = z.strictObject({ creatureIds: z.array(id).min(1).max(TEAM_SIZE) }) satisfies z.ZodType<LoadoutBody>;
export const startBattleSchema = z.strictObject({ mode: z.enum(['normal', 'highStakes']), creatureIds: z.array(id).min(1).max(TEAM_SIZE), wagerId: id.optional() }) satisfies z.ZodType<StartBattleBody>;
export const startExpeditionSchema = z.strictObject({ islandId: contentId, campId: contentId.nullable(), creatureIds: z.array(id).min(1).max(TEAM_SIZE) }) satisfies z.ZodType<StartExpeditionBody>;
export const moveExpeditionSchema = z.strictObject({ nodeId: contentId }) satisfies z.ZodType<MoveExpeditionBody>;
export const chooseOptionSchema = z.strictObject({ choiceId: contentId }) satisfies z.ZodType<ChooseOptionBody>;
const goalId = z.string().regex(/^[a-z0-9-]{1,40}$/);
export const claimSchema = z.strictObject({ goalId }) satisfies z.ZodType<ClaimBody>;
export const milestoneSchema = z.strictObject({ at: z.int().positive() }) satisfies z.ZodType<ClaimMilestoneBody>;
export const speciesParam = z.object({ speciesId: z.coerce.number().int().positive().max(2 ** 31 - 1) });
export const titleSchema = z.strictObject({ titleId: goalId.nullable() }) satisfies z.ZodType<TitleBody>;
export const startTowerSchema = z.strictObject({ creatureIds: z.array(id).min(1).max(TEAM_SIZE), floor: z.int().min(1).max(10_000) }) satisfies z.ZodType<StartTowerBody>;
export const chooseBoonSchema = z.strictObject({ boonId: contentId }) satisfies z.ZodType<ChooseBoonBody>;
export const battleActionSchema = z.strictObject({
  version: z.int().nonnegative(),
  action: z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('attack'), target: unitId }),
    z.strictObject({ type: z.literal('defend') }),
    z.strictObject({ type: z.literal('skill'), skillId: z.string().max(40), target: unitId }),
    z.strictObject({ type: z.literal('item'), itemId: z.enum(['brew', 'anchor', 'fog', 'secondWind', 'balm', 'ward']) }),
    z.strictObject({ type: z.literal('finisher'), target: unitId }),
  ]),
}) satisfies z.ZodType<BattleActionBody>;
const duelTeam = z.array(id).length(DUEL_TEAM, `Choose ${DUEL_TEAM} driftkin`);
export const duelTeamSchema = z.strictObject({ creatureIds: duelTeam }) satisfies z.ZodType<DuelTeamBody>;
export const inviteToDuelSchema = z.strictObject({ creatureIds: duelTeam, friendshipId: id.nullable() }) satisfies z.ZodType<InviteToDuelBody>;
export const joinDuelSchema = z.strictObject({ creatureIds: duelTeam, code: z.string().trim().toUpperCase().regex(CODE_PATTERN, 'That is not a duel code') }) satisfies z.ZodType<JoinDuelBody>;
export const addFriendSchema = z.strictObject({ username }) satisfies z.ZodType<AddFriendBody>;
export const rosterQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  sort: z.enum(['newest', 'power', 'level', 'tier', 'affinity', 'name']).default('newest'),
  role: z.enum(['Tanker', 'Combat', 'Support']).optional(),
  element: z.string().max(12).optional(),
  search: z.string().trim().max(30).optional(),
  ready: z.literal('true').optional(),
});
export const pageQuerySchema = z.object({ page: z.coerce.number().int().min(1).max(1000).default(1) });
const treat = z.enum(['plum', 'kelp', 'nut', 'root', 'mint', 'ribbon', 'marble', 'whistle', 'pebble', 'posy']);
export const careSchema = z.strictObject({ act: z.enum(['pet', 'feed', 'play', 'talk', 'rest', 'gift', 'practise']), item: treat.optional() }) satisfies z.ZodType<CareBody>;
export const lookSchema = z.strictObject({ skin: z.boolean().optional(), accessory: z.boolean().optional(), voice: z.boolean().optional() }) satisfies z.ZodType<LookBody>;
export const sceneSchema = z.strictObject({ sceneId: contentId }) satisfies z.ZodType<SceneBody>;
export const landmarkSchema = z.strictObject({ landmarkId: contentId }) satisfies z.ZodType<LandmarkBody>;
export const swapSchema = z.strictObject({ give: treat, take: treat }) satisfies z.ZodType<SwapBody>;
export const spotParam = z.object({ spotId: contentId });
export const teamQuerySchema = z.object({ ids: z.string().max(120).transform((ids) => ids.split(',')).pipe(z.array(id).min(1).max(TEAM_SIZE)) });
export const idParam = z.object({ id });
