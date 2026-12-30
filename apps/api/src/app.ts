import { randomInt } from 'node:crypto';
import cookieParser from 'cookie-parser';
import express, { Router, type Request, type RequestHandler, type Response } from 'express';
import { ipKeyGenerator } from 'express-rate-limit';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';
import type { Config } from './config.js';
import {
  addFriendSchema, approachSchema, battleActionSchema, callSchema, careSchema, changePasswordSchema, chooseBoonSchema, chooseOptionSchema, claimSchema, commandsSchema, drawSchema, dryRunSchema, duelTeamSchema, evolveSchema, flagSchema, forecastSchema, idParam, inviteToDuelSchema, joinDuelSchema, joinExpeditionSchema, landmarkSchema, lensSchema, lineupsQuerySchema, loadoutSchema, loginSchema, lookSchema, mateSchema, milestoneSchema, moveExpeditionSchema, offerSchema, pageQuerySchema, passwordSchema, placeSchema, practiceParam, readSchema, recoverSchema, registerSchema, rehearsalQuerySchema, rosterQuerySchema, saveLineupSchema, sceneSchema, scoutQuerySchema, shadowSchema, slotParam, speciesParam, spotParam, startBattleSchema, starterSchema, startExpeditionSchema, startShiftSchema, startSleeperSchema, startTowerSchema, suggestQuerySchema, swapSchema, titleSchema, trialSchema, upgradeSkillSchema,
} from './contracts/schemas.js';
import type { Db } from './db/client.js';
import { AppError, notFound } from './http/errors.js';
import { guideGate } from './http/gates.js';
import { limiter } from './http/limits.js';
import { callerOf, handleErrors, parse, playerIdOf, requirePlayer } from './http/middleware.js';
import type { Hub } from './live/hub.js';
import type { Live } from './live/live.js';
import { liveStream } from './live/stream.js';
import { adminRoutes, type AdminLimits } from './modules/admin/routes.js';
import * as adventure from './modules/adventure/service.js';
import { replaceCodes } from './modules/auth/recovery.js';
import * as auth from './modules/auth/service.js';
import * as battle from './modules/battle/service.js';
import * as bond from './modules/bond/service.js';
import * as captain from './modules/captain/service.js';
import * as cove from './modules/cove/service.js';
import * as lobby from './modules/duel/lobby.js';
import * as friends from './modules/friends/service.js';
import { publishedOdds, type Random } from './modules/gacha/odds.js';
import * as gacha from './modules/gacha/service.js';
import * as guide from './modules/guide/service.js';
import * as almanac from './modules/journal/almanac.js';
import * as journal from './modules/journal/service.js';
import * as mill from './modules/mill/service.js';
import * as player from './modules/player/service.js';
import * as practice from './modules/practice/service.js';
import * as savedLineups from './modules/roster/lineups/saved.js';
import * as lineups from './modules/roster/lineups/service.js';
import { readTo } from './modules/roster/reading.js';
import * as roster from './modules/roster/service.js';
import { startTrial } from './modules/roster/trials.js';
import * as deep from './modules/deep/service.js';
import * as tower from './modules/tower/service.js';

const REFRESH_COOKIE = 'refresh';
const HOUR_MS = 3_600_000;
// Slows guessing from many addresses
const PER_NAME = { minute: 5, hour: 20 };
// Of the guesses a minute allows, how many minutes' worth an hour does
const MINUTES_OF_GUESSES = 6;
// Of the accounts an hour allows, how many hours' worth a day does
const HOURS_OF_NEWCOMERS = 3;
// Minutes, but newcomers and account changes by the hour. Each rehearsal is a dozen whole fights
const LIMITS: Limits = { auth: 20, failedLogins: 10, game: 240, newcomers: 20, changes: 10, rehearsals: 15, admin: { signIn: 6, use: 300 } };
const RANDOM_STEPS = 2 ** 47;
const secureRandom: Random = () => randomInt(RANDOM_STEPS) / RANDOM_STEPS;

export interface AppOptions { db: Db; config: Config; logger: Logger; live: Live; random?: Random; limits?: Partial<Limits> }
export interface Limits { auth: number; failedLogins: number; game: number; newcomers: number; changes: number; rehearsals: number; admin: AdminLimits }

export function createApp({ db, config, logger, live, random = secureRandom, limits: chosen }: AppOptions) {
  const limits = { ...LIMITS, ...chosen };
  const app = express();
  app.set('trust proxy', config.proxyHops);
  app.disable('x-powered-by');
  app.use(pinoHttp({
    logger, autoLogging: { ignore: ({ url }) => url === '/health' },
    // Headers hold tokens and cookies
    serializers: { req: ({ id, method, url, raw }) => ({ id, method, url, from: raw.ip }), res: ({ statusCode }) => ({ status: statusCode }) },
  }));
  app.use(helmet());
  app.use(express.json({ limit: '16kb' }));
  app.get('/health', (_request, response) => void response.json({ ok: true }));
  // Players' own data, never kept by anything in between
  app.use('/api', (_request, response, next) => {
    response.setHeader('cache-control', 'private, no-cache');
    next();
  });
  const guesser = (request: Request) => `${ipKeyGenerator(request.ip ?? '')} ${loginName(request)}`;
  const guesses = () => [
    limiter(limits.failedLogins, { keyGenerator: guesser, skipSuccessfulRequests: true }),
    limiter(limits.failedLogins * MINUTES_OF_GUESSES, { windowMs: HOUR_MS, keyGenerator: guesser, skipSuccessfulRequests: true }),
  ];
  // Counted apart, so filling up one door leaves the other open
  const slow: AuthLimits = {
    all: limiter(limits.auth),
    login: [
      ...guesses(), limiter(limits.failedLogins * PER_NAME.minute, { keyGenerator: loginName, skipSuccessfulRequests: true }),
      limiter(limits.failedLogins * PER_NAME.hour, { windowMs: HOUR_MS, keyGenerator: loginName, skipSuccessfulRequests: true }),
    ],
    recover: guesses(),
    register: [
      limiter(limits.newcomers, { windowMs: HOUR_MS, skipFailedRequests: true }), limiter(limits.newcomers * HOURS_OF_NEWCOMERS, { windowMs: 24 * HOUR_MS, skipFailedRequests: true }),
    ],
  };
  const slowChanges = [limiter(limits.failedLogins, { keyGenerator: playerIdOf, skipSuccessfulRequests: true }), limiter(limits.changes, { windowMs: HOUR_MS, keyGenerator: playerIdOf })];
  app.use('/api/admin', adminRoutes({ db, live, config }, limiter, limits.admin));
  app.use('/api', authRoutes(db, config, live.hub, slow));
  app.get('/api/gacha/odds', (_request, response) => void response.json(publishedOdds()));
  app.use('/api', requirePlayer(config.jwtSecret, db), limiter(limits.game, { keyGenerator: playerIdOf }), accountRoutes(db, config, live.hub, slowChanges), guideGate(db), gameRoutes(db, random, limiter(limits.rehearsals, { keyGenerator: playerIdOf })), liveRoutes(db, live));
  app.use(() => { throw notFound('Nothing here'); });
  app.use(handleErrors(logger));
  return app;
}

const loginName = (request: Request) => String(request.body?.username ?? '').trim().toLowerCase().slice(0, 20);

const sendSession = (response: Response, config: Config, status: number, { refreshToken, response: body, recoveryCodes }: auth.Session) =>
  void response.status(status).cookie(REFRESH_COOKIE, refreshToken, { ...cookieFor(config), maxAge: auth.SESSION_DAYS * 86_400_000 }).json({ ...body, ...(recoveryCodes ? { recoveryCodes } : {}) });
const cookieFor = ({ production }: Config) => ({ httpOnly: true, secure: production, sameSite: 'lax', path: '/api/auth' }) as const;

// Every other device hears at once that its session is over
function startOver(response: Response, config: Config, hub: Hub, session: auth.Session) {
  hub.hangUp(session.response.player.id);
  sendSession(response, config, 200, session);
}

interface AuthLimits { all: RequestHandler; login: RequestHandler[]; recover: RequestHandler[]; register: RequestHandler[] }
function authRoutes(db: Db, config: Config, hub: Hub, slow: AuthLimits) {
  const routes = Router();
  // Blocks cross-site form posts
  const sameOrigin: RequestHandler = (request, _response, next) => {
    if (request.get('x-requested-with') !== 'game') throw new AppError(403, 'forbidden', 'Request blocked');
    next();
  };
  // Crafted cookies can parse as objects
  const tokenOf = (request: Request): string | undefined => {
    const token: unknown = request.cookies[REFRESH_COOKIE];
    return typeof token === 'string' ? token : undefined;
  };

  routes.use('/auth', slow.all, sameOrigin, cookieParser());
  routes.post('/auth/register', ...slow.register, async (request, response) => sendSession(response, config, 201, await auth.register(db, config, parse(registerSchema, request.body))));
  routes.post('/auth/login', ...slow.login, async (request, response) => sendSession(response, config, 200, await auth.login(db, config, parse(loginSchema, request.body))));
  routes.post('/auth/recover', ...slow.recover, async (request, response) => startOver(response, config, hub, await auth.recover(db, config, parse(recoverSchema, request.body))));
  routes.post('/auth/refresh', async (request, response) => sendSession(response, config, 200, await auth.refresh(db, config.jwtSecret, tokenOf(request))));
  routes.post('/auth/logout', async (request, response) => {
    await auth.endSession(db, tokenOf(request));
    response.clearCookie(REFRESH_COOKIE, cookieFor(config)).status(204).end();
  });
  return routes;
}

// The player's own account, once signed in
function accountRoutes(db: Db, config: Config, hub: Hub, slow: RequestHandler[]) {
  const routes = Router();
  routes.get('/account', async (request, response) => void response.json(await auth.accountView(db, playerIdOf(request))));
  routes.post('/account/codes', ...slow, async (request, response) => {
    await auth.requirePassword(db, playerIdOf(request), parse(passwordSchema, request.body).password);
    response.json(await replaceCodes(db, callerOf(request), config.hashCost));
  });
  routes.post('/account/codes/saved', async (request, response) => void response.json(await auth.codesAreSaved(db, playerIdOf(request))));
  routes.post('/account/password', ...slow, async (request, response) =>
    startOver(response, config, hub, await auth.changePassword(db, config, callerOf(request), parse(changePasswordSchema, request.body))));
  routes.post('/account/elsewhere', ...slow, async (request, response) => startOver(response, config, hub, await auth.leaveElsewhere(db, config, callerOf(request))));
  return routes;
}

function gameRoutes(db: Db, random: Random, limitRehearsals: RequestHandler) {
  const routes = Router();
  const id = (params: unknown) => parse(idParam, params).id;

  routes.get('/player', async (request, response) => void response.json(await player.playerView(db, playerIdOf(request))));
  routes.put('/player/loadout', async (request, response) => void response.json(await player.saveLoadout(db, playerIdOf(request), parse(loadoutSchema, request.body).creatureIds)));
  routes.get('/starter', (request, response) => void response.json({ options: player.starterOptions(playerIdOf(request)) }));
  routes.post('/starter', async (request, response) => void response.status(201).json(await player.chooseStarter(db, playerIdOf(request), parse(starterSchema, request.body).speciesId)));

  routes.get('/gacha', async (request, response) => void response.json(await gacha.gachaState(db, playerIdOf(request))));
  routes.post('/gacha/draw', async (request, response) => void response.json(await gacha.drawGuest(db, random, playerIdOf(request), parse(drawSchema, request.body))));
  routes.get('/gacha/visitors', async (request, response) => void response.json(await gacha.visitorsPage(db, playerIdOf(request), parse(pageQuerySchema, request.query).page)));
  routes.post('/gacha/approach', async (request, response) => void response.json(await gacha.beginApproach(db, random, playerIdOf(request), parse(approachSchema, request.body))));
  routes.post('/gacha/offer', async (request, response) => void response.json(await gacha.makeOffer(db, random, playerIdOf(request), parse(offerSchema, request.body))));
  routes.post('/gacha/place', async (request, response) => void response.json(await gacha.goToPlace(db, playerIdOf(request), parse(placeSchema, request.body))));
  routes.post('/gacha/lens', async (request, response) => void response.json(await gacha.pointLens(db, playerIdOf(request), parse(lensSchema, request.body))));
  routes.post('/gacha/shadow', async (request, response) => void response.json(await gacha.callShadow(db, playerIdOf(request), parse(shadowSchema, request.body))));
  routes.post('/gacha/look', async (request, response) => void response.json(await gacha.lookAround(db, playerIdOf(request))));
  routes.post('/gacha/call', async (request, response) => void response.json(await gacha.callOnce(db, random, playerIdOf(request), parse(callSchema, request.body))));

  routes.get('/captain', async (request, response) => void response.json(await captain.captainSheet(db, playerIdOf(request))));
  routes.put('/captain', async (request, response) => void response.json(await captain.saveCommands(db, playerIdOf(request), parse(commandsSchema, request.body).commandIds)));
  routes.get('/practice', async (request, response) => void response.json(await practice.practiceBoard(db, playerIdOf(request))));
  routes.post('/practice/:practiceId/start', async (request, response) => void response.status(201).json(await practice.startLesson(db, random, playerIdOf(request), parse(practiceParam, request.params).practiceId)));
  routes.post('/practice/:practiceId/finish', async (request, response) => void response.json(await practice.endLesson(db, playerIdOf(request), parse(practiceParam, request.params).practiceId)));

  routes.get('/roster', async (request, response) => void response.json(await roster.listRoster(db, playerIdOf(request), parse(rosterQuerySchema, request.query))));
  routes.get('/roster/scout', async (request, response) => void response.json(await roster.scout(db, playerIdOf(request), parse(scoutQuerySchema, request.query))));
  routes.get('/roster/suggestion', async (request, response) => void response.json(await roster.suggest(db, playerIdOf(request), parse(suggestQuerySchema, request.query))));
  routes.get('/roster/lineups', async (request, response) => void response.json(await lineups.readLineups(db, playerIdOf(request), parse(lineupsQuerySchema, request.query))));
  routes.post('/roster/dry-run', limitRehearsals, async (request, response) => void response.json(await lineups.dryRun(db, playerIdOf(request), parse(dryRunSchema, request.body))));
  routes.put('/roster/saved-lineups/:slot', async (request, response) => void response.json(await savedLineups.saveLineup(db, playerIdOf(request), parse(slotParam, request.params).slot, parse(saveLineupSchema, request.body))));
  routes.delete('/roster/saved-lineups/:slot', async (request, response) => void response.json(await savedLineups.dropLineup(db, playerIdOf(request), parse(slotParam, request.params).slot)));
  routes.get('/roster/:id', async (request, response) => void response.json(await roster.readCreature(db, playerIdOf(request), id(request.params))));
  routes.get('/roster/:id/family', async (request, response) => void response.json(await roster.readFamily(db, playerIdOf(request), id(request.params))));
  routes.get('/roster/:id/rehearsal', async (request, response) => void response.json(await practice.rehearseMove(db, playerIdOf(request), id(request.params), parse(rehearsalQuerySchema, request.query).skill)));
  routes.post('/roster/:id/evolve', async (request, response) => void response.json(await roster.evolve(db, playerIdOf(request), id(request.params), parse(evolveSchema, request.body).targetSpeciesId)));
  routes.post('/roster/:id/trial', async (request, response) => void response.status(201).json(await startTrial(db, random, playerIdOf(request), id(request.params), parse(trialSchema, request.body))));
  routes.post('/roster/:id/read', async (request, response) => void response.json(await readTo(db, random, playerIdOf(request), id(request.params), parse(readSchema, request.body))));
  routes.post('/roster/:id/star', async (request, response) => void response.json(await roster.starUp(db, playerIdOf(request), id(request.params))));
  routes.post('/roster/:id/skill', async (request, response) => void response.json(await roster.upgradeSkill(db, playerIdOf(request), id(request.params), parse(upgradeSkillSchema, request.body).skillId)));

  routes.get('/roster/:id/bond', async (request, response) => void response.json(await bond.readCompanion(db, playerIdOf(request), id(request.params))));
  routes.post('/roster/:id/care', async (request, response) => void response.json(await bond.care(db, playerIdOf(request), id(request.params), parse(careSchema, request.body))));
  routes.put('/roster/:id/look', async (request, response) => void response.json(await bond.wear(db, playerIdOf(request), id(request.params), parse(lookSchema, request.body))));
  routes.post('/roster/:id/scenes', async (request, response) => void response.json(await bond.watchScene(db, playerIdOf(request), id(request.params), parse(sceneSchema, request.body).sceneId)));
  routes.post('/roster/:id/errand', async (request, response) => void response.json(await bond.finishErrand(db, playerIdOf(request), id(request.params))));

  routes.get('/guide', async (request, response) => void response.json(await guide.guideView(db, playerIdOf(request))));
  routes.post('/guide/landmarks', async (request, response) => void response.json(await guide.lookAt(db, playerIdOf(request), parse(landmarkSchema, request.body).landmarkId)));
  routes.get('/cove', async (request, response) => void response.json(await cove.coveView(db, playerIdOf(request))));
  routes.post('/cove/spots/:spotId', async (request, response) => void response.json(await cove.searchSpot(db, playerIdOf(request), parse(spotParam, request.params).spotId)));
  routes.post('/cove/swaps', async (request, response) => void response.json(await cove.swapTreats(db, playerIdOf(request), parse(swapSchema, request.body))));

  routes.get('/battles/active', async (request, response) => void response.json(await battle.activeBattle(db, playerIdOf(request))));
  routes.post('/battles', async (request, response) => void response.status(201).json(await battle.startBattle(db, random, playerIdOf(request), parse(startBattleSchema, request.body))));
  routes.post('/battles/:id/actions', async (request, response) => {
    const { version, action } = parse(battleActionSchema, request.body);
    response.json(await battle.playAction(db, random, playerIdOf(request), id(request.params), version, action));
  });
  routes.post('/battles/:id/mate', async (request, response) => void response.json(await battle.leadBattle(db, random, playerIdOf(request), id(request.params), parse(mateSchema, request.body))));
  routes.post('/battles/:id/forfeit', async (request, response) => void response.json(await battle.forfeitBattle(db, random, playerIdOf(request), id(request.params))));

  routes.get('/adventure', async (request, response) => void response.json(await adventure.adventureView(db, playerIdOf(request))));
  routes.post('/adventure/expeditions', async (request, response) => void response.status(201).json(await adventure.startExpedition(db, playerIdOf(request), parse(startExpeditionSchema, request.body))));
  routes.post('/adventure/expeditions/:id/join', async (request, response) => void response.json(await adventure.joinExpedition(db, playerIdOf(request), id(request.params), parse(joinExpeditionSchema, request.body).creatureId)));
  routes.post('/adventure/expeditions/:id/move', async (request, response) => void response.json(await adventure.moveExpedition(db, random, playerIdOf(request), id(request.params), parse(moveExpeditionSchema, request.body).nodeId)));
  routes.post('/adventure/expeditions/:id/choose', async (request, response) => void response.json(await adventure.chooseOption(db, random, playerIdOf(request), id(request.params), parse(chooseOptionSchema, request.body).choiceId)));
  routes.post('/adventure/expeditions/:id/leave', async (request, response) => void response.json(await adventure.leaveExpedition(db, playerIdOf(request), id(request.params))));

  routes.get('/journal', async (request, response) => void response.json(await journal.journalView(db, playerIdOf(request))));
  routes.post('/journal/claim', async (request, response) => void response.json(await journal.claimGoal(db, playerIdOf(request), parse(claimSchema, request.body).goalId)));
  routes.put('/journal/title', async (request, response) => void response.json(await journal.setTitle(db, playerIdOf(request), parse(titleSchema, request.body).titleId)));
  routes.get('/almanac', async (request, response) => void response.json(await almanac.almanacView(db, playerIdOf(request))));
  routes.get('/almanac/:speciesId', async (request, response) => void response.json(await almanac.almanacPage(db, playerIdOf(request), parse(speciesParam, request.params).speciesId)));
  routes.post('/almanac/milestones', async (request, response) => void response.json(await almanac.claimMilestone(db, playerIdOf(request), parse(milestoneSchema, request.body).at)));

  routes.get('/mill', async (request, response) => void response.json(await mill.millView(db, playerIdOf(request))));
  routes.get('/mill/forecast', async (request, response) => void response.json(await mill.forecast(db, playerIdOf(request), parse(forecastSchema, request.query))));
  routes.post('/mill/shifts', async (request, response) => void response.status(201).json(await mill.startShift(db, playerIdOf(request), parse(startShiftSchema, request.body))));
  routes.post('/mill/shifts/:id/home', async (request, response) => void response.json(await mill.callHome(db, random, playerIdOf(request), id(request.params))));
  routes.post('/mill/upgrade', async (request, response) => void response.json(await mill.upgradeMill(db, playerIdOf(request))));

  routes.get('/deep', async (request, response) => void response.json(await deep.deepView(db, playerIdOf(request))));
  routes.post('/deep/fights', async (request, response) => void response.status(201).json(await deep.startSleeper(db, random, playerIdOf(request), parse(startSleeperSchema, request.body))));
  routes.put('/deep/flag', async (request, response) => void response.json(await deep.setFlag(db, playerIdOf(request), parse(flagSchema, request.body).flag)));
  routes.get('/tower', async (request, response) => void response.json(await tower.towerView(db, playerIdOf(request))));
  routes.get('/tower/leaderboard', async (request, response) => void response.json(await tower.leaderboard(db, playerIdOf(request))));
  routes.post('/tower/runs', async (request, response) => void response.status(201).json(await tower.startTower(db, playerIdOf(request), parse(startTowerSchema, request.body))));
  routes.post('/tower/runs/:id/climb', async (request, response) => void response.json(await tower.climb(db, random, playerIdOf(request), id(request.params))));
  routes.post('/tower/runs/:id/boon', async (request, response) => void response.json(await tower.chooseBoon(db, playerIdOf(request), id(request.params), parse(chooseBoonSchema, request.body).boonId)));
  routes.post('/tower/runs/:id/leave', async (request, response) => void response.json(await tower.leaveTower(db, playerIdOf(request), id(request.params))));
  return routes;
}

function liveRoutes(db: Db, live: Live) {
  const { hub, room } = live;
  const routes = Router();
  const id = (params: unknown) => parse(idParam, params).id;
  const sendLobby = async (request: Request, response: Response) => void response.json(await lobby.lobbyView(db, live, playerIdOf(request)));
  const sendFriends = async (request: Request, response: Response) => void response.json(await friends.friendsView(db, live, playerIdOf(request)));

  routes.get('/live', liveStream(hub));

  routes.get('/duels/lobby', sendLobby);
  routes.post('/duels/search', async (request, response) => {
    await room.search(playerIdOf(request), parse(duelTeamSchema, request.body).creatureIds);
    await sendLobby(request, response);
  });
  routes.delete('/duels/search', async (request, response) => {
    room.stopSearch(playerIdOf(request));
    await sendLobby(request, response);
  });
  routes.post('/duels/invite', async (request, response) => {
    await lobby.invite(db, live, playerIdOf(request), parse(inviteToDuelSchema, request.body));
    await sendLobby(request, response);
  });
  routes.delete('/duels/invite', async (request, response) => {
    await lobby.cancelInvite(db, live, playerIdOf(request));
    await sendLobby(request, response);
  });
  routes.delete('/duels/calls/:id', async (request, response) => {
    await lobby.declineCall(db, live, playerIdOf(request), id(request.params));
    await sendLobby(request, response);
  });
  routes.post('/duels/join', async (request, response) => {
    await lobby.joinDuel(db, live, playerIdOf(request), parse(joinDuelSchema, request.body));
    await sendLobby(request, response);
  });
  routes.get('/duels/current', async (request, response) => void response.json({ duel: await room.current(playerIdOf(request)) }));
  routes.post('/duels/:id/actions', async (request, response) => {
    const { version, action } = parse(battleActionSchema, request.body);
    response.json(await room.act(playerIdOf(request), id(request.params), version, action));
  });
  routes.post('/duels/:id/forfeit', async (request, response) => void response.json(await room.forfeit(playerIdOf(request), id(request.params))));

  routes.get('/friends', sendFriends);
  routes.post('/friends', async (request, response) => {
    await friends.addFriend(db, live, playerIdOf(request), parse(addFriendSchema, request.body).username);
    await sendFriends(request, response);
  });
  routes.post('/friends/:id/accept', async (request, response) => {
    await friends.acceptFriend(db, live, playerIdOf(request), id(request.params));
    await sendFriends(request, response);
  });
  routes.delete('/friends/:id', async (request, response) => {
    await friends.removeFriend(db, live, playerIdOf(request), id(request.params));
    await sendFriends(request, response);
  });
  return routes;
}
