import { z } from 'zod';
import type {
  AddStaffBody, AdminAction, AdminLoginBody, AdminPasswordBody, AdminSetupBody, AuditQuery, ConfirmedDeed, Deed, EditFamiliarBody, EditStaffBody, ExperienceBody, FamiliarsQuery, GiveFamiliarBody, PlayersQuery, ResourcesBody, StatusBody, Unlock, UnlockBody,
} from '@hollowtide/contracts/admin';
import type { Feature, Resource, SleeperId } from '@hollowtide/contracts';
import { FEATURES } from '../content/journey.js';
import { SLEEPERS } from '../content/sleepers.js';
import { RESOURCES } from '../economy/ledger.js';
import { LIMITS } from '../modules/admin/catalogue.js';
import { ADMIN_ROLES } from '../modules/admin/permissions.js';

const oneOf = <T extends string>(ids: readonly T[]) => z.enum(ids as [T, ...T[]]);
const deed = { requestId: z.uuid(), reason: z.string().trim().min(3, 'Say why, in a few words').max(300) };
const confirm = z.string().max(40);
const page = z.coerce.number().int().min(1).max(100_000).default(1);
const search = z.string().trim().max(60).optional().transform((value) => value || undefined);
const contentId = z.string().regex(/^[a-z][a-zA-Z0-9-]{0,40}$/);
const upTo = (most: number, least = 0) => z.int(`Use a whole number`).min(least, `At least ${least}`).max(most, `At most ${most}`);
const day = z.iso.date().optional();
const known = z.string().min(1, 'Type your password').max(200);
const chosen = z.string().min(12, 'Use at least 12 characters').max(200);

const ACTIONS: Record<AdminAction, true> = {
  resources: true, experience: true, 'familiar.give': true, 'familiar.edit': true, 'familiar.remove': true, 'familiar.return': true, unlock: true, status: true, recovery: true, signout: true, reset: true, restore: true,
  'admin.signin': true, 'admin.refused': true, 'admin.setup': true, 'admin.password': true, 'staff.add': true, 'staff.edit': true, 'staff.code': true,
};

export const adminName = z.string().trim().regex(/^[A-Za-z0-9_ ]{2,30}$/, 'Use 2 to 30 letters, numbers or spaces');
export const adminLoginSchema = z.strictObject({ name: z.string().trim().min(1, 'Type your name').max(40), password: known }) satisfies z.ZodType<AdminLoginBody>;
export const adminSetupSchema = z.strictObject({ code: z.string().trim().min(1, 'Type your setup code').max(60), password: chosen }) satisfies z.ZodType<AdminSetupBody>;
export const adminPasswordSchema = z.strictObject({ current: known, password: chosen }) satisfies z.ZodType<AdminPasswordBody>;

export const playersQuerySchema = z.object({
  page, search, status: z.enum(['active', 'suspended', 'banned', 'online']).optional(), sort: z.enum(['seen', 'joined', 'level', 'name', 'familiars']).default('seen'), way: z.enum(['up', 'down']).default('down'),
}) satisfies z.ZodType<PlayersQuery>;
export const familiarsQuerySchema = z.object({
  page, search, removed: z.enum(['true', 'false']).optional().transform((value) => value === 'true'), sort: z.enum(['power', 'level', 'newest', 'name', 'tier']).default('power'),
}) satisfies z.ZodType<FamiliarsQuery>;
export const ledgerQuerySchema = z.object({ page, resource: oneOf<Resource>(RESOURCES).optional() });
export const auditQuerySchema = z.object({ page, player: search, admin: search, action: oneOf(Object.keys(ACTIONS) as AdminAction[]).optional(), from: day, to: day }) satisfies z.ZodType<AuditQuery>;

export const deedSchema = z.strictObject(deed) satisfies z.ZodType<Deed>;
export const confirmedSchema = z.strictObject({ ...deed, confirm }) satisfies z.ZodType<ConfirmedDeed>;
export const resourcesSchema = z.strictObject({ ...deed, changes: z.partialRecord(oneOf<Resource>(RESOURCES), z.int().min(-LIMITS.amount).max(LIMITS.amount)) }) satisfies z.ZodType<ResourcesBody>;
export const experienceSchema = z.strictObject({ ...deed, level: upTo(LIMITS.level, 1), exp: z.int().min(0) }) satisfies z.ZodType<ExperienceBody>;

const rank = upTo(LIMITS.rank, 1);
const shape = {
  level: upTo(LIMITS.star * LIMITS.levelsPerStar, 1), star: upTo(LIMITS.star, 1), ranks: z.strictObject({ role: rank, element: rank, signature: rank }), affinity: upTo(LIMITS.affinity),
};
export const giveFamiliarSchema = z.strictObject({ ...deed, speciesId: z.int().positive(), count: upTo(20, 1), as: z.enum(['duplicate', 'separate']), shape: z.strictObject(shape).optional() })
  .refine((body) => body.as === 'separate' || !body.shape, { message: 'A duplicate cannot be shaped', path: ['shape'] }) satisfies z.ZodType<GiveFamiliarBody>;
export const editFamiliarSchema = z.strictObject({ ...deed, ...shape, speciesId: z.int().positive() }) satisfies z.ZodType<EditFamiliarBody>;

const unlock = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('guide'), step: upTo(LIMITS.guide) }),
  z.strictObject({ kind: z.literal('island'), id: contentId, to: z.enum(['finished', 'untouched']) }),
  z.strictObject({ kind: z.literal('camp'), id: contentId, camp: contentId }),
  z.strictObject({ kind: z.literal('sleeper'), id: oneOf<SleeperId>(SLEEPERS.map(({ id }) => id)), depth: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]) }),
  z.strictObject({ kind: z.literal('spire'), floor: upTo(LIMITS.spire) }),
  z.strictObject({ kind: z.literal('mill'), level: upTo(LIMITS.millLevel, 1) }),
  z.strictObject({ kind: z.literal('feature'), id: oneOf<Feature>(FEATURES), open: z.boolean() }),
]) satisfies z.ZodType<Unlock>;
export const unlockSchema = z.strictObject({ ...deed, unlock }) satisfies z.ZodType<UnlockBody>;
export const statusSchema = z.strictObject({ ...deed, confirm, status: z.enum(['active', 'suspended', 'banned']), until: z.iso.datetime().nullable(), note: z.string().trim().max(200) }) satisfies z.ZodType<StatusBody>;

const role = oneOf(ADMIN_ROLES);
export const addStaffSchema = z.strictObject({ ...deed, name: adminName, role }) satisfies z.ZodType<AddStaffBody>;
export const editStaffSchema = z.strictObject({ ...deed, role, active: z.boolean() }) satisfies z.ZodType<EditStaffBody>;
export const pairParam = z.object({ id: z.uuid(), other: z.uuid() });
