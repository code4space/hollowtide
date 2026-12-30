import cookieParser from 'cookie-parser';
import { Router, type Request, type RequestHandler, type Response } from 'express';
import { ipKeyGenerator } from 'express-rate-limit';
import type { AdminSelf, Permission } from '@hollowtide/contracts/admin';
import {
  addStaffSchema, adminLoginSchema, adminPasswordSchema, adminSetupSchema, auditQuerySchema, confirmedSchema, deedSchema, editFamiliarSchema, editStaffSchema, experienceSchema, familiarsQuerySchema, giveFamiliarSchema,
  ledgerQuerySchema, pairParam, playersQuerySchema, resourcesSchema, statusSchema, unlockSchema,
} from '../../contracts/admin-schemas.js';
import { idParam } from '../../contracts/schemas.js';
import { AppError, notFound, unauthorized } from '../../http/errors.js';
import { allowance, type Limiter } from '../../http/limits.js';
import { parse } from '../../http/middleware.js';
import * as accounts from './accounts.js';
import type { Office } from './act.js';
import { readAudit, type Acting } from './audit.js';
import * as backups from './backups.js';
import { CATALOGUE } from './catalogue.js';
import * as familiars from './familiars.js';
import { may } from './permissions.js';
import * as players from './players.js';
import * as purse from './purse.js';
import * as staff from './staff.js';
import { unlock } from './unlocks.js';

const COOKIE = 'office';
const HOUR = 3_600_000;
// Lines stay for good, so strangers get only so many
const REFUSALS_AN_HOUR = 60;
const GUESSES_PER_NAME = 20;
export interface AdminLimits { signIn: number; use: number }

const signedIn = new WeakMap<Request, AdminSelf>();
function selfOf(request: Request): AdminSelf {
  const self = signedIn.get(request);
  if (!self) throw unauthorized('Please sign in');
  return self;
}
const actingOf = (request: Request): Acting => ({ id: selfOf(request).id, name: selfOf(request).name, address: request.ip ?? '' });

// Nothing here can be reached with a player's token, and every route names what it takes
export function adminRoutes(office: Office, limiter: Limiter, limits: AdminLimits) {
  const { db, live, config } = office;
  const routes = Router();
  const cookie = { httpOnly: true, secure: config.production, sameSite: 'strict', path: '/api/admin' } as const;
  const tokenOf = (request: Request): string => {
    const token: unknown = request.cookies[COOKIE];
    return typeof token === 'string' ? token : '';
  };
  const open = (response: Response, status: number, { self, token }: staff.SignedIn) => void response.status(status).cookie(COOKIE, token, { ...cookie, maxAge: staff.SESSION_HOURS * HOUR }).json(self);
  const id = (request: Request) => parse(idParam, request.params).id;
  const other = (request: Request) => parse(pairParam, request.params).other;

  const fromTheOffice: RequestHandler = (request, response, next) => {
    if (request.get('x-requested-with') !== 'office') throw new AppError(403, 'forbidden', 'Request blocked');
    response.setHeader('cache-control', 'no-store');
    next();
  };
  const guess = (request: Request) => `${ipKeyGenerator(request.ip ?? '')} office`;
  const limitGuesses = [
    limiter(limits.signIn, { keyGenerator: guess, skipSuccessfulRequests: true }), limiter(limits.signIn * 5, { windowMs: HOUR, keyGenerator: guess, skipSuccessfulRequests: true }),
  ];

  const limitName = limiter(limits.signIn * GUESSES_PER_NAME, { windowMs: HOUR, keyGenerator: (request) => String(request.body?.name ?? '').trim().toLowerCase().slice(0, 40), skipSuccessfulRequests: true });
  const worthNoting = allowance(REFUSALS_AN_HOUR, HOUR);

  routes.use(fromTheOffice, cookieParser());
  routes.post('/session', ...limitGuesses, limitName, async (request, response) => open(response, 201, await staff.signIn(db, config, parse(adminLoginSchema, request.body), request.ip ?? '', worthNoting)));
  routes.post('/setup', ...limitGuesses, async (request, response) => open(response, 201, await staff.setUp(db, config, parse(adminSetupSchema, request.body), request.ip ?? '')));

  routes.use(async (request, _response, next) => {
    const self = await staff.readSession(db, tokenOf(request));
    if (!self) throw unauthorized('Please sign in');
    signedIn.set(request, self);
    next();
  }, limiter(limits.use, { keyGenerator: (request) => selfOf(request).id }));

  const needs = (permission: Permission): RequestHandler => (request, _response, next) => {
    if (!may(selfOf(request).role, permission)) throw new AppError(403, 'not_allowed', 'Your role does not allow that');
    next();
  };

  routes.get('/session', (request, response) => void response.json(selfOf(request)));
  routes.delete('/session', async (request, response) => {
    await staff.endSession(db, tokenOf(request));
    response.clearCookie(COOKIE, cookie).status(204).end();
  });
  routes.post('/password', ...limitGuesses, async (request, response) => open(response, 200, await staff.changePassword(db, config, actingOf(request), parse(adminPasswordSchema, request.body))));

  const read = needs('players.read');
  routes.get('/catalogue', read, (_request, response) => void response.json(CATALOGUE));
  routes.get('/overview', read, async (_request, response) => void response.json(await players.readOverview(db, live.hub)));
  routes.get('/players', read, async (request, response) => void response.json(await players.listPlayers(db, live.hub, parse(playersQuerySchema, request.query))));
  routes.get('/players/:id', read, async (request, response) => void response.json(await players.readPlayer(db, live.hub, id(request))));
  routes.get('/players/:id/familiars', read, async (request, response) => void response.json(await familiars.readFamiliars(db, id(request), parse(familiarsQuerySchema, request.query))));
  routes.get('/players/:id/ledger', read, async (request, response) => {
    const { page, resource } = parse(ledgerQuerySchema, request.query);
    response.json(await players.readLedger(db, id(request), page, resource));
  });
  routes.get('/players/:id/backups', read, async (request, response) => void response.json(await backups.readBackups(db, id(request))));

  const grant = needs('players.grant');
  routes.post('/players/:id/resources', grant, async (request, response) => void response.json(await purse.changeResources(office, actingOf(request), id(request), parse(resourcesSchema, request.body))));
  routes.post('/players/:id/experience', grant, async (request, response) => void response.json(await purse.setExperience(office, actingOf(request), id(request), parse(experienceSchema, request.body))));
  routes.post('/players/:id/familiars', grant, async (request, response) => void response.json(await familiars.giveFamiliar(office, actingOf(request), id(request), parse(giveFamiliarSchema, request.body))));
  routes.put('/players/:id/familiars/:other', grant, async (request, response) => void response.json(await familiars.editFamiliar(office, actingOf(request), id(request), other(request), parse(editFamiliarSchema, request.body))));
  routes.post('/players/:id/familiars/:other/remove', grant, async (request, response) => void response.json(await familiars.removeFamiliar(office, actingOf(request), id(request), other(request), parse(deedSchema, request.body))));
  routes.post('/players/:id/familiars/:other/return', grant, async (request, response) => void response.json(await familiars.returnFamiliar(office, actingOf(request), id(request), other(request), parse(deedSchema, request.body))));
  routes.post('/players/:id/unlocks', needs('players.unlock'), async (request, response) => void response.json(await unlock(office, actingOf(request), id(request), parse(unlockSchema, request.body))));

  routes.post('/players/:id/status', needs('players.moderate'), async (request, response) => void response.json(await accounts.setStatus(office, actingOf(request), id(request), parse(statusSchema, request.body))));
  routes.post('/players/:id/sign-out', needs('players.moderate'), async (request, response) => void response.json(await accounts.signOut(office, actingOf(request), id(request), parse(deedSchema, request.body))));
  routes.post('/players/:id/recovery', needs('players.recover'), async (request, response) => void response.json(await accounts.issueRecovery(office, actingOf(request), id(request), parse(deedSchema, request.body))));
  routes.post('/players/:id/reset', needs('players.reset'), async (request, response) => void response.json(await backups.resetPlayer(office, actingOf(request), id(request), parse(confirmedSchema, request.body))));
  routes.post('/players/:id/backups/:other/restore', needs('players.reset'), async (request, response) =>
    void response.json(await backups.restorePlayer(office, actingOf(request), id(request), other(request), parse(confirmedSchema, request.body))));

  routes.get('/audit', needs('audit.read'), async (request, response) => void response.json(await readAudit(db, parse(auditQuerySchema, request.query))));

  const manage = needs('staff.manage');
  routes.get('/staff', manage, async (request, response) => void response.json(await staff.readStaff(db, selfOf(request).id)));
  routes.post('/staff', manage, async (request, response) => void response.status(201).json(await staff.addStaff(db, actingOf(request), parse(addStaffSchema, request.body))));
  routes.put('/staff/:id', manage, async (request, response) => void response.json(await staff.editStaff(db, actingOf(request), id(request), parse(editStaffSchema, request.body))));
  routes.post('/staff/:id/setup', manage, async (request, response) => void response.json(await staff.renewStaff(db, actingOf(request), id(request), parse(deedSchema, request.body))));

  routes.use(() => { throw notFound('Nothing here'); });
  return routes;
}
