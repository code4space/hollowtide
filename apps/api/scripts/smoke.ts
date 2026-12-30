import { randomUUID } from 'node:crypto';
import type {
  AdventureStep, AdventureView, ApiError, AuthResponse, BattleAction, BattleStep, BattleView, CareAct, CareResult, Charm, CreatureView, GachaState, GuideView,
  IslandView, JournalView, PlayerView, OfferResult, PracticeId, RosterPage, StarterResponse, Treat,
} from '@hollowtide/contracts';
import { litMoves } from './asks.js';
import { touchesFor } from './touches.js';

// A new player walks the whole guide over HTTP
const BASE = process.env.API_URL ?? 'http://localhost:3101';
const CHARMS: Charm[] = ['shell', 'reed', 'pearl', 'moon'];
const FOODS: Treat[] = ['plum', 'kelp', 'nut', 'root', 'mint'];
const COMPANY: CareAct[] = ['pet', 'play', 'talk', 'rest', 'practise'];
const TRIES = 12;
const MOVES = 60;
const WEARY = 50;
const PRACTICE_AFTER_LOSS = 3;
// One address behind each door
const DOORS = {
  starter: '/starter', adventure: '/adventure', encounter: '/gacha', journal: '/journal', almanac: '/almanac', tower: '/tower', duels: '/duels/lobby',
} as const;
const tally = { won: 0, lost: 0, rounds: 0, refused: 0 };
let token = '';

async function send(method: string, path: string, body?: object) {
  const response = await fetch(`${BASE}/api${path}`, {
    method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20_000),
    headers: { 'content-type': 'application/json', 'x-requested-with': 'game', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
  return { status: response.status, payload: await response.json() as unknown };
}
async function call<T>(method: string, path: string, body?: object): Promise<T> {
  const { status, payload } = await send(method, path, body);
  if (status >= 400) throw new Error(`${method} ${path} -> ${status} ${JSON.stringify(payload)}`);
  return payload as T;
}
async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    if (await fetch(`${BASE}/health`).then((r) => r.ok, () => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Server did not start');
}
const getPlayer = () => call<PlayerView>('GET', '/player');
const crew = async () => (await call<RosterPage>('GET', '/roster?sort=power')).creatures;
const teamIds = async () => (await crew()).slice(0, 3).map(({ id }) => id);

function choose({ forecast, momentum, units }: BattleView): BattleAction {
  const isTaunting = (id: string) => units.some((unit) => unit.id === id && unit.effects.taunting);
  const worth = ({ damage, fells, breaks, target }: BattleView['forecast'][number]) => damage + (fells ? 1000 : 0) + (breaks ? 50 : 0) + (isTaunting(target) ? 5000 : 0);
  const best = [...forecast].filter(({ action }) => action !== 'ultimate').sort((a, b) => worth(b) - worth(a))[0];
  const target = best?.target ?? units.find(({ side, hp }) => side === 1 && hp > 0)!.id;
  if (momentum[0] >= 100) return { type: 'ultimate', target };
  return !best || best.action === 'attack' ? { type: 'attack', target } : { type: 'skill', skillId: best.action, target };
}
async function fight(opening: BattleStep): Promise<boolean> {
  let { battle } = opening;
  while (battle.winner === null) ({ battle } = await call<BattleStep>('POST', `/battles/${battle.id}/actions`, { version: battle.version, action: choose(battle) }));
  tally[battle.winner === 0 ? 'won' : 'lost'] += 1;
  tally.rounds += battle.round;
  return battle.winner === 0;
}
// Tries what is lit until it is right, then plays on
async function drill(id: PracticeId) {
  let { battle } = await call<BattleStep>('POST', `/practice/${id}/start`);
  while (battle.winner === null) {
    const moves = battle.drill?.asks ? litMoves(battle) : [choose(battle)];
    let next: BattleView | null = null;
    for (const action of moves) {
      const { status, payload } = await send('POST', `/battles/${battle.id}/actions`, { version: battle.version, action });
      if (status === 200) { next = (payload as BattleStep).battle; break; }
      if ((payload as ApiError).error.code !== 'drill_step') throw new Error(`${id}: ${status} ${JSON.stringify(payload)}`);
    }
    if (!next) throw new Error(`${id}: nothing that is lit was taken at "${battle.drill?.title}"`);
    battle = next;
  }
  if (battle.winner !== 0) throw new Error(`${id}: lost a drill`);
}
const practise = async () => fight(await call<BattleStep>('POST', '/battles', { mode: 'normal', creatureIds: await teamIds() }));

async function lookAround() {
  for (const landmarkId of ['boat', 'bell', 'prints']) await call('POST', '/guide/landmarks', { landmarkId });
}
async function chooseStarter() {
  const { options } = await call<StarterResponse>('GET', '/starter');
  await call('POST', '/starter', { speciesId: options.find(({ role }) => role === 'Combat')!.id });
}
const care = (id: string, act: CareAct, item?: Treat) => call<CareResult>('POST', `/roster/${id}/care`, { act, item });
async function feed(id: string) {
  const { balances } = await getPlayer();
  const food = FOODS.find((option) => balances[option] > 0);
  if (food) await care(id, 'feed', food);
}
async function makeFriends() {
  const [partner] = await crew();
  await care(partner!.id, 'pet');
  await feed(partner!.id);
}
async function spendTheDay() {
  for (const { id } of await crew()) {
    for (const act of COMPANY) await care(id, act);
    await feed(id);
  }
  if ((await getPlayer()).journey.step?.id === 'wishes') await sail('drybell', () => false);
}
async function befriend() {
  let gacha = await call<GachaState>('GET', '/gacha');
  if (!gacha.encounter && !gacha.shadows && !gacha.balances.draw) return claimAll();
  if (!gacha.encounter && !gacha.shadows) gacha = await call<GachaState>('POST', '/gacha/draw', { currentEncounterId: null });
  if (gacha.shadows) gacha = await call<GachaState>('POST', '/gacha/shadow', { index: 0 });
  while (gacha.encounter) {
    const { encounter, balances } = gacha;
    const charm = CHARMS.find((option) => balances[option] > 0);
    if (!charm) return claimAll();
    const { id: encounterId, refusals } = encounter;
    const { encounter: baited } = await call<GachaState>('POST', '/gacha/approach', { encounterId, charm, refusals });
    gacha = (await call<OfferResult>('POST', '/gacha/offer', { encounterId, refusals, touches: touchesFor(baited!.approach!, 0.6) })).state;
  }
}
async function claimAll() {
  const { goals } = await call<JournalView>('GET', '/journal');
  for (const { id } of goals.filter(({ state }) => state === 'ready')) await call('POST', '/journal/claim', { goalId: id });
}
async function growStronger() {
  await claimAll();
  for (const { id } of (await crew()).slice(0, 3)) {
    const { skills } = await call<CreatureView>('GET', `/roster/${id}`);
    const { balances } = await getPlayer();
    const skill = skills.find(({ upgradeCost, unlocksAt }) => unlocksAt === null && upgradeCost !== null && upgradeCost <= balances.dust);
    if (skill) await call('POST', `/roster/${id}/skill`, { skillId: skill.id });
  }
}

// First step towards the nearest node somebody wants
function wayTo({ nodes }: IslandView, moves: string[], wanted: (node: IslandView['nodes'][number]) => boolean): string | undefined {
  const seen = new Set(moves);
  let edge = moves.map((id) => ({ id, first: id }));
  while (edge.length) {
    const near = edge.map(({ id, first }) => ({ node: nodes.find((node) => node.id === id)!, first }));
    const hit = near.find(({ node }) => wanted(node));
    if (hit) return hit.first;
    edge = near.flatMap(({ node, first }) => node.exits.filter((id) => !seen.has(id) && seen.add(id)).map((id) => ({ id, first })));
  }
  return undefined;
}
function nextMove(island: IslandView, moves: string[], health: number): string {
  return (health < WEARY ? wayTo(island, moves, ({ kind }) => kind === 'camp') : undefined)
    ?? wayTo(island, moves, ({ cleared, kind }) => !cleared && kind !== 'warden')
    ?? wayTo(island, moves, ({ kind }) => kind === 'warden')
    ?? moves[0]!;
}
// Goes ashore until done, beaten or out of moves
async function sail(islandId: string, isDone: (island: IslandView) => boolean): Promise<boolean> {
  const mapOf = ({ islands }: AdventureView) => islands.find(({ id }) => id === islandId)!;
  const campId = mapOf(await call<AdventureView>('GET', '/adventure')).camps.at(-1) ?? null;
  let { adventure, battle } = await call<AdventureStep>('POST', '/adventure/expeditions', { islandId, campId, creatureIds: await teamIds() });
  let isStanding = true;
  for (let i = 0; i < MOVES && isStanding && adventure.expedition && !isDone(mapOf(adventure)); i++) {
    const { id, choices, moves, team } = adventure.expedition;
    const health = team.reduce((sum, member) => sum + member.health, 0) / team.length;
    ({ adventure, battle } = choices.length
      ? await call<AdventureStep>('POST', `/adventure/expeditions/${id}/choose`, { choiceId: choices[0]!.id })
      : await call<AdventureStep>('POST', `/adventure/expeditions/${id}/move`, { nodeId: nextMove(mapOf(adventure), moves, health) }));
    if (!battle) continue;
    isStanding = await fight(battle);
    adventure = await call<AdventureView>('GET', '/adventure');
  }
  if (adventure.expedition) await call('POST', `/adventure/expeditions/${adventure.expedition.id}/leave`);
  return isDone(mapOf(adventure));
}
async function conquer(islandId: string, isDone: (island: IslandView) => boolean) {
  await growStronger();
  if (await sail(islandId, isDone)) return;
  for (let i = 0; i < PRACTICE_AFTER_LOSS; i++) await practise();
}

const DEEDS: Record<string, () => Promise<unknown>> = {
  ashore: lookAround,
  partner: chooseStarter,
  trust: makeFriends,
  ropes: () => drill('turns'),
  landing: () => sail('drybell', ({ nodes }) => nodes.some(({ cleared }) => cleared)),
  company: befriend,
  word: () => drill('captain'),
  pages: claimAll,
  wishes: spendTheDay,
  crew: befriend,
  together: () => drill('together'),
  practice: practise,
  tollgrim: () => conquer('drybell', ({ completed }) => completed),
  weather: () => drill('weather'),
  lamps: () => conquer('lanternmire', ({ camps }) => camps.length > 0),
};

async function checkDoors({ journey: { open } }: PlayerView) {
  for (const [feature, path] of Object.entries(DOORS)) {
    const { status, payload } = await send('GET', path);
    const isShut = status === 403 && (payload as ApiError).error.code === 'feature_locked';
    const shouldBeOpen = (open as string[]).includes(feature);
    if (isShut === shouldBeOpen) throw new Error(`GET ${path} answers ${status}, but ${feature} is ${shouldBeOpen ? 'open' : 'locked'}`);
    if (isShut) tally.refused += 1;
  }
}
async function walk(id: string) {
  for (let i = 1; i <= TRIES; i++) {
    await DEEDS[id]!();
    const player = await getPlayer();
    if (player.journey.step?.id !== id) return { player, tries: i };
  }
  throw new Error(`Still at "${id}" after ${TRIES} tries`);
}

await waitForServer();
const { accessToken, player: newcomer } = await call<AuthResponse>('POST', '/auth/register', { username: `smoke_${randomUUID().slice(0, 8)}`, password: 'smoke-test-1' });
token = accessToken;
let player = newcomer;
while (player.journey.step) {
  const { id, at, of } = player.journey.step;
  await checkDoors(player);
  const start = performance.now();
  const done = await walk(id);
  console.log(`${at}/${of} ${id}: ${done.tries} ${done.tries === 1 ? 'try' : 'tries'}, ${((performance.now() - start) / 1000).toFixed(1)} s`);
  player = done.player;
}
await checkDoors(player);
const { lessons, locks } = await call<GuideView>('GET', '/guide');
if (locks.length || lessons.some(({ state }) => state !== 'done')) throw new Error('The guide is over, but not everything is open');
console.log({ ...tally, kinds: player.creatureCount, trainerLevel: player.trainerLevel, open: player.journey.open.length });
