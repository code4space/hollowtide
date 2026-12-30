import { z } from 'zod';
import { CODE_PATTERN, DUEL_TEAM } from '../content/duels.js';
import { COMMAND_IDS, COMMAND_SLOTS } from '../content/captain.js';
import { TEAM_SIZE } from '../content/economy.js';
import { ELEMENTS } from '../content/elements.js';
import { PLACE_IDS, placeNamed } from '../content/places.js';
import { PRACTICE_IDS } from '../content/practice.js';
import { TALENT_IDS } from '../content/talents.js';
import type {
  AddFriendBody, ApproachBody, BattleActionBody, CallBody, CareBody, ChooseBoonBody, ChooseOptionBody, ChangePasswordBody, ChooseStarterBody, ClaimBody, ClaimMilestoneBody, CommandsBody, Credentials, DrawBody, DryRunBody, DuelTeamBody, Element, EvolveBody, FlagBody, ForecastQuery, InviteToDuelBody, JoinDuelBody, LandmarkBody, LensBody, LoadoutBody, LookBody, MateBody, MoveExpeditionBody, OfferBody, PasswordBody, PlaceBody, ReadBody, RecoverBody, SaveLineupBody, SceneBody, ShadowBody, StartBattleBody, StartShiftBody, TrialBody,
  JoinExpeditionBody, StartExpeditionBody, StartSleeperBody, StartTowerBody, SwapBody, TalentId, TitleBody, UpgradeSkillBody,
} from '@hollowtide/contracts';

const id = z.uuid();
const username = z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, 'Use 3 to 20 letters, numbers or underscores');
const contentId = z.string().regex(/^[a-z]{1,20}$/);
const unitId = z.string().regex(/^[ab][0-2]$/);

const newPassword = z.string().min(8, 'Use at least 8 characters').max(200, 'Password is too long');
const knownPassword = z.string().min(1, 'Type your password').max(200);
export const registerSchema = z.strictObject({ username, password: newPassword }) satisfies z.ZodType<Credentials>;
export const loginSchema = z.strictObject({ username, password: knownPassword }) satisfies z.ZodType<Credentials>;
export const recoverSchema = z.strictObject({ username, code: z.string().trim().min(1, 'Type one of your codes').max(40), password: newPassword }) satisfies z.ZodType<RecoverBody>;
export const passwordSchema = z.strictObject({ password: knownPassword }) satisfies z.ZodType<PasswordBody>;
export const changePasswordSchema = z.strictObject({ current: knownPassword, password: newPassword }) satisfies z.ZodType<ChangePasswordBody>;
export const starterSchema = z.strictObject({ speciesId: z.int().positive() }) satisfies z.ZodType<ChooseStarterBody>;
const charm = z.enum(['reed', 'shell', 'pearl', 'moon']);
const refusals = z.int().min(0);
export const drawSchema = z.strictObject({ currentEncounterId: id.nullable(), lure: charm.optional() }) satisfies z.ZodType<DrawBody>;
export const approachSchema = z.strictObject({ encounterId: id, charm, refusals }) satisfies z.ZodType<ApproachBody>;
// More touches than any approach asks for are no play
const instant = z.number().min(0).max(60_000);
const press = z.union([instant, z.tuple([instant, instant]).refine(([began, ended]) => ended >= began)]);
export const offerSchema = z.strictObject({ encounterId: id, refusals, touches: z.array(press).max(30).nullable() }) satisfies z.ZodType<OfferBody>;
const place = z.enum(PLACE_IDS);
export const placeSchema = z.strictObject({ place }) satisfies z.ZodType<PlaceBody>;
export const lensSchema = z.strictObject({ element: z.enum(placeNamed('orrery').elements).nullable() }) satisfies z.ZodType<LensBody>;
export const shadowSchema = z.strictObject({ index: z.literal([0, 1]) }) satisfies z.ZodType<ShadowBody>;
export const callSchema = z.strictObject({
  plan: z.strictObject({ place, tier: z.literal([1, 2, 3, 4, 5, 6, 7, 8]).nullable(), species: z.int().positive().nullable(), bait: z.array(charm).max(4), offers: z.literal([0, 1, 2, 3, 4, 5]) }),
  currentEncounterId: id.nullable(),
}) satisfies z.ZodType<CallBody>;
const commandId = z.enum(COMMAND_IDS);
export const commandsSchema = z.strictObject({ commandIds: z.array(commandId).min(1).max(COMMAND_SLOTS) }) satisfies z.ZodType<CommandsBody>;
export const practiceParam = z.object({ practiceId: z.enum(PRACTICE_IDS) });
export const evolveSchema = z.strictObject({ targetSpeciesId: z.int().positive() }) satisfies z.ZodType<EvolveBody>;
export const trialSchema = z.strictObject({ targetSpeciesId: z.int().positive().max(2 ** 31 - 1), creatureIds: z.array(id).min(1).max(TEAM_SIZE) }) satisfies z.ZodType<TrialBody>;
export const readSchema = z.strictObject({ book: z.enum(['notes', 'log', 'memoir']), count: z.int().min(1).max(999) }) satisfies z.ZodType<ReadBody>;
const program = z.enum(['wheel', 'errands', 'songs']);
export const startShiftSchema = z.strictObject({ creatureId: id, program, hours: z.int().positive().max(24) }) satisfies z.ZodType<StartShiftBody>;
export const forecastSchema = z.object({ creatureId: id, program }) satisfies z.ZodType<ForecastQuery>;
export const upgradeSkillSchema = z.strictObject({ skillId: z.string().max(40) }) satisfies z.ZodType<UpgradeSkillBody>;
export const loadoutSchema = z.strictObject({ creatureIds: z.array(id).min(1).max(TEAM_SIZE) }) satisfies z.ZodType<LoadoutBody>;
export const startBattleSchema = z.strictObject({ mode: z.enum(['normal', 'highStakes']), creatureIds: z.array(id).min(1).max(TEAM_SIZE), wagerId: id.optional() }) satisfies z.ZodType<StartBattleBody>;
export const startExpeditionSchema = z.strictObject({ islandId: contentId, campId: contentId.nullable(), creatureIds: z.array(id).min(1).max(TEAM_SIZE) }) satisfies z.ZodType<StartExpeditionBody>;
export const joinExpeditionSchema = z.strictObject({ creatureId: id }) satisfies z.ZodType<JoinExpeditionBody>;
export const moveExpeditionSchema = z.strictObject({ nodeId: contentId }) satisfies z.ZodType<MoveExpeditionBody>;
export const chooseOptionSchema = z.strictObject({ choiceId: contentId }) satisfies z.ZodType<ChooseOptionBody>;
const goalId = z.string().regex(/^[a-z0-9-]{1,40}$/);
export const claimSchema = z.strictObject({ goalId }) satisfies z.ZodType<ClaimBody>;
export const milestoneSchema = z.strictObject({ at: z.int().positive() }) satisfies z.ZodType<ClaimMilestoneBody>;
export const speciesParam = z.object({ speciesId: z.coerce.number().int().positive().max(2 ** 31 - 1) });
export const titleSchema = z.strictObject({ titleId: goalId.nullable() }) satisfies z.ZodType<TitleBody>;
export const startTowerSchema = z.strictObject({ creatureIds: z.array(id).min(1).max(TEAM_SIZE), floor: z.int().min(1).max(10_000) }) satisfies z.ZodType<StartTowerBody>;
const sleeperId = z.enum(['harrowhull', 'axolullaby', 'fugurnace', 'tempesteel', 'horologgerhead']);
export const startSleeperSchema = z.strictObject({
  sleeperId, depth: z.union([z.literal(1), z.literal(2), z.literal(3)]), creatureIds: z.array(id).min(1).max(TEAM_SIZE), restless: z.boolean().optional(),
}) satisfies z.ZodType<StartSleeperBody>;
export const flagSchema = z.strictObject({ flag: sleeperId.nullable() }) satisfies z.ZodType<FlagBody>;
export const chooseBoonSchema = z.strictObject({ boonId: contentId }) satisfies z.ZodType<ChooseBoonBody>;
export const battleActionSchema = z.strictObject({
  version: z.int().nonnegative(),
  action: z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('attack'), target: unitId }),
    z.strictObject({ type: z.literal('defend') }),
    z.strictObject({ type: z.literal('skill'), skillId: z.string().max(40), target: unitId }),
    z.strictObject({ type: z.literal('command'), commandId, target: unitId.optional() }),
    z.strictObject({ type: z.literal('ultimate'), target: unitId }),
  ]),
}) satisfies z.ZodType<BattleActionBody>;
export const mateSchema = z.strictObject({ version: z.int().nonnegative(), stance: z.enum(['balanced', 'aggressive', 'defensive', 'boss']) }) satisfies z.ZodType<MateBody>;
const duelTeam = z.array(id).length(DUEL_TEAM, `Choose ${DUEL_TEAM} driftkin`);
export const duelTeamSchema = z.strictObject({ creatureIds: duelTeam }) satisfies z.ZodType<DuelTeamBody>;
export const inviteToDuelSchema = z.strictObject({ creatureIds: duelTeam, friendshipId: id.nullable() }) satisfies z.ZodType<InviteToDuelBody>;
export const joinDuelSchema = z.strictObject({ creatureIds: duelTeam, code: z.string().trim().toUpperCase().regex(CODE_PATTERN, 'That is not a duel code') }) satisfies z.ZodType<JoinDuelBody>;
export const addFriendSchema = z.strictObject({ username }) satisfies z.ZodType<AddFriendBody>;
const teamIds = z.string().max(120).transform((ids) => ids.split(',')).pipe(z.array(id).min(1).max(TEAM_SIZE));
// One page of the roster, and the team
const manyIds = z.string().max(1800).transform((ids) => ids.split(',')).pipe(z.array(id).max(48));
const element = z.enum(ELEMENTS as [Element, ...Element[]]);
// Foes with a comma between them, the elements of one with a dot
const foes = z.string().max(400).transform((text) => text.split(',').map((foe) => foe.split('.'))).pipe(z.array(z.array(element).min(1).max(3)).max(30));
const outlook = { foes: foes.default([]), rule: z.literal('even').optional(), level: z.coerce.number().int().min(1).max(200).optional() };
export const scoutQuerySchema = z.object({ team: teamIds.default([]), looks: manyIds.default([]), ...outlook });
export const suggestQuerySchema = z.object({ without: manyIds.default([]), ...outlook });
export const lineupsQuerySchema = z.object(outlook);
export const dryRunSchema = z.strictObject({
  creatureIds: z.array(id).min(1).max(TEAM_SIZE), foes: z.array(z.array(element).min(1).max(3)).max(30).optional(), level: z.int().min(1).max(200).optional(),
}) satisfies z.ZodType<DryRunBody>;
export const saveLineupSchema = z.strictObject({
  name: z.string().trim().min(1, 'Give it a name').max(24, 'Keep the name within 24 letters'),
  creatureIds: z.array(id).length(TEAM_SIZE).refine((ids) => new Set(ids).size === ids.length, 'Choose three different Familiars'),
}) satisfies z.ZodType<SaveLineupBody>;
export const slotParam = z.object({ slot: z.coerce.number().int().min(1).max(6) });
export const rosterQuerySchema = z.object({
  ids: teamIds.optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  sort: z.enum(['newest', 'power', 'level', 'tier', 'element', 'affinity', 'name']).default('newest'),
  way: z.enum(['down', 'up']).default('down'),
  role: z.enum(['Tanker', 'Combat', 'Support']).optional(),
  element: z.string().max(12).optional(),
  search: z.string().trim().max(30).optional(),
  ready: z.literal('true').optional(),
  tier: z.coerce.number().int().min(1).max(8).optional(),
  talent: z.enum(TALENT_IDS as [TalentId, ...TalentId[]]).optional(),
  // Only those who hit the foes hard, or do the team good
  strong: z.literal('true').optional(), fits: z.literal('true').optional(), team: teamIds.optional(), ...outlook,
});
export const rehearsalQuerySchema = z.object({ skill: z.string().max(40).optional() });
export const pageQuerySchema = z.object({ page: z.coerce.number().int().min(1).max(1000).default(1) });
const treat = z.enum(['plum', 'kelp', 'nut', 'root', 'mint', 'ribbon', 'marble', 'whistle', 'pebble', 'posy']);
export const careSchema = z.strictObject({ act: z.enum(['pet', 'feed', 'play', 'talk', 'rest', 'gift', 'practise']), item: treat.optional() }) satisfies z.ZodType<CareBody>;
export const lookSchema = z.strictObject({ skin: z.boolean().optional(), accessory: z.boolean().optional(), voice: z.boolean().optional() }) satisfies z.ZodType<LookBody>;
export const sceneSchema = z.strictObject({ sceneId: contentId }) satisfies z.ZodType<SceneBody>;
export const landmarkSchema = z.strictObject({ landmarkId: contentId }) satisfies z.ZodType<LandmarkBody>;
export const swapSchema = z.strictObject({ give: treat, take: treat }) satisfies z.ZodType<SwapBody>;
export const spotParam = z.object({ spotId: contentId });
export const idParam = z.object({ id });
