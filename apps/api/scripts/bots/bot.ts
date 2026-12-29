import { eq } from 'drizzle-orm';
import type {
  ActiveBattleResponse, AdventureStep, AdventureView, AlmanacPage, AlmanacView, AuthResponse, BattleAction, BattleStep, BattleView, Charm, ClaimResult, CreatureView, EvolveResult, GachaState, IslandView,
  JournalView, LookAroundResult, MilestoneResult, PlayerView, PracticeBoard, PracticeView, Role, RosterPage, StarterResponse, OfferResult, PlaceId, PlaceView, TowerStep, TowerView,
} from '@hollowtide/contracts';
import { battles } from '../../src/db/schema.js';
import { litMoves } from '../asks.js';
import type { Policy } from '../policies.js';
import { finishGuide } from '../seed/guide.js';
import { touchesFor } from '../touches.js';
import { findEarlyPages, findNamedStrangers, findRiddlesSolved, findSecrets, findSpoilers } from './leaks.js';
import type { World } from './world.js';

export const CHARMS: Charm[] = ['reed', 'shell', 'pearl', 'moon'];
const ROLES: Role[] = ['Tanker', 'Combat', 'Support'];
const GRIND_AFTER_LOSS = 3;
// How well it catches, from 0 to 1
const HANDS = 0.6;
const WANDER_LIMIT = 80;
// The page gives the same advice
const FITTING: Record<'common' | 'middle' | 'rare', Charm[]> = { common: ['reed', 'shell', 'pearl'], middle: ['shell', 'reed', 'pearl'], rare: ['moon', 'pearl', 'shell', 'reed'] };
const fittingFor = (tier: number) => FITTING[tier >= 6 ? 'rare' : tier >= 3 ? 'middle' : 'common'];
// More than this goes on the sand
const SPARE_BAIT = 12;
// How often it points the lens anew before a search
const TURNS_LENS = 0.1;
const TIRED = 0.45;

export interface Fight { mode: string; place: string; star: number; rank: number; won: boolean; rounds: number; team: number; foes: number; at: number }
export interface Checkpoint { at: number; level: number; star: number; rank: number; kinds: number; dust: number; shard: number; draws: number; bait: number }
const grownOf = (team: CreatureView[]) =>
  ({ star: average(team.map(({ star }) => star)), rank: average(team.flatMap(({ skills }) => skills.map(({ rank }) => rank))) });
export interface Milestone { at: number; text: string; level: number }

export class Bot {
  readonly fights: Fight[] = [];
  readonly milestones: Milestone[] = [];
  readonly checkpoints: Checkpoint[] = [];
  readonly problems = new Set<string>();
  readonly rolls = { draws: 0, baited: 0, throws: 0, caught: 0, escaped: 0, grown: 0, evolved: 0, trials: 0, goals: 0, expeditions: 0, wipes: 0 };
  readonly searched: Record<PlaceId, number> = { glade: 0, stair: 0, orrery: 0 };
  readonly name: string;
  held: Partial<Record<Charm, number>> = {};
  playerId = '';
  private token = '';
  private expedition = 0;

  constructor(private readonly world: World, index: number, private readonly policy: Policy, private readonly budget: number, readonly scatters: boolean) {
    this.name = `bot_${index}`;
  }

  async live() {
    const { accessToken, player } = await this.call<AuthResponse>('POST', '/auth/register', { username: this.name, password: 'bot-password-1' });
    this.token = accessToken;
    this.playerId = player.id;
    await finishGuide(this.world.db, player.id);
    const { options } = await this.call<StarterResponse>('GET', '/starter');
    await this.call('POST', '/starter', { speciesId: options[Math.floor(Math.random() * options.length)]!.id });
    const { lessons } = await this.call<PracticeBoard>('GET', '/practice');
    for (const lesson of lessons) if (lesson.battle) await this.drill(lesson);
    while (this.fights.length < this.budget) {
      await this.prepare();
      await this.record();
      const before = this.fights.length;
      const next = (await this.adventure()).islands.find((island) => island.unlocked && !island.completed);
      const lost = next ? !(await this.explore(next)) : !(await this.climb());
      if (lost || this.fights.length === before) for (let i = 0; i < GRIND_AFTER_LOSS; i++) { await this.arena(); await this.prepare(); }
    }
    await this.inspect();
  }

  private async call<T>(method: string, path: string, body?: object): Promise<T> {
    const response = await fetch(this.world.url + path, {
      method, body: body && JSON.stringify(body),
      headers: { 'content-type': 'application/json', 'x-requested-with': 'game', ...(this.token ? { authorization: `Bearer ${this.token}` } : {}) },
    });
    const payload: unknown = await response.json();
    if (!response.ok) throw new Error(`${this.name}: ${method} ${path} -> ${response.status} ${JSON.stringify(payload)}`);
    for (const leak of findSecrets(payload)) this.problems.add(`${method} ${path.replace(/[0-9a-f-]{36}/, ':id')} leaks ${leak}`);
    return payload as T;
  }

  private async record() {
    if (this.fights.length < (this.checkpoints.at(-1)?.at ?? -10) + 10) return;
    const [{ befriended }, { balances }, team] = [await this.call<AlmanacView>('GET', '/almanac'), await this.call<PlayerView>('GET', '/player'), await this.team()];
    this.checkpoints.push({ at: this.fights.length, level: average(team.map(({ level }) => level)), ...grownOf(team), kinds: befriended, dust: balances.dust, shard: balances.shard, draws: this.rolls.draws, bait: Object.values(this.held).reduce((sum, count) => sum + count, 0) });
  }

  private note(text: string, level: number) { this.milestones.push({ at: this.fights.length, text, level }); }

  // Between fights: draw, grow, claim
  private async prepare() {
    await this.claimGoals();
    let gacha = await this.call<GachaState>('GET', '/gacha');
    const spare = () => (this.scatters ? gacha.lures.find(({ charm }) => gacha.balances[charm] >= SPARE_BAIT)?.charm : undefined);
    while (gacha.encounter || gacha.shadows || gacha.balances.draw > 0 || spare()) {
      if (!gacha.encounter && !gacha.shadows) gacha = await this.search(await this.wander(gacha), gacha.balances.draw ? undefined : spare());
      if (gacha.shadows) gacha = await this.callShadow(gacha.shadows);
      const { encounter, balances } = gacha;
      const charm = fittingFor(encounter!.species.tier).find((option) => balances[option] > 0);
      if (!charm) break;
      const { encounter: baited } = await this.call<GachaState>('POST', '/gacha/approach', { encounterId: encounter!.id, charm, refusals: encounter!.refusals });
      const result = await this.call<OfferResult>('POST', '/gacha/offer', { encounterId: encounter!.id, refusals: encounter!.refusals, touches: touchesFor(baited!.approach!, HANDS) });
      this.rolls.throws += 1;
      if (result.caught) this.rolls.caught += 1;
      if (result.escaped) this.rolls.escaped += 1;
      gacha = result.state;
    }
    this.held = Object.fromEntries(CHARMS.map((charm) => [charm, gacha.balances[charm]]));
    for (const creature of await this.team()) await this.grow(creature);
  }

  // Goes where most is missing, and looks around there
  private async wander(gacha: GachaState): Promise<GachaState> {
    const missing = ({ kinds: { all, befriended } }: PlaceView) => (all - befriended) / all;
    const { id, look } = gacha.places.filter(({ open }) => open).sort((a, b) => missing(b) - missing(a))[0]!;
    let now = id === gacha.place ? gacha : await this.call<GachaState>('POST', '/gacha/place', { place: id });
    if (look) ({ state: now } = await this.call<LookAroundResult>('POST', '/gacha/look'));
    if (id !== 'orrery' || Math.random() > TURNS_LENS) return now;
    const { elements } = now.places.find((place) => place.id === id)!;
    return this.call<GachaState>('POST', '/gacha/lens', { element: elements[Math.floor(Math.random() * elements.length)]! });
  }
  private async search({ place }: GachaState, lure?: Charm): Promise<GachaState> {
    const found = await this.call<GachaState>('POST', '/gacha/draw', { currentEncounterId: null, lure });
    this.rolls[lure ? 'baited' : 'draws'] += 1;
    this.searched[place] += 1;
    if (found.encounter?.grown) { this.rolls.grown += 1; this.note(`${found.encounter.species.name} came grown`, found.encounter.grown.level); }
    return found;
  }
  // A new face before an old one
  private callShadow({ options }: NonNullable<GachaState['shadows']>) {
    const { index } = options.find(({ meeting }) => meeting !== 'crew') ?? options[0]!;
    return this.call<GachaState>('POST', '/gacha/shadow', { index });
  }

  private async claimGoals() {
    const { goals } = await this.call<JournalView>('GET', '/journal');
    for (const { id } of goals.filter(({ state }) => state === 'ready')) {
      await this.call<ClaimResult>('POST', '/journal/claim', { goalId: id });
      this.rolls.goals += 1;
    }
  }

  private async grow({ id }: CreatureView) {
    await this.tryTrial(id);
    // The last one may have spent the dust
    const creature = await this.call<CreatureView>('GET', `/roster/${id}`);
    let { balances } = await this.call<PlayerView>('GET', '/player');
    for (const problem of findRiddlesSolved(creature)) this.problems.add(problem);
    const evolution = creature.evolutions.find(({ ready }) => ready);
    let current = creature;
    if (evolution) {
      ({ creature: current, balances } = await this.call<EvolveResult>('POST', `/roster/${creature.id}/evolve`, { targetSpeciesId: evolution.speciesId }));
      this.rolls.evolved += 1;
      this.note(`${creature.species.name} evolves into ${current.species.name}`, current.level);
    }
    if (current.starUpCost !== null && balances.shard >= current.starUpCost) current = await this.call<CreatureView>('POST', `/roster/${creature.id}/star`);
    const skill = current.skills.find(({ next, unlocksAt }) => unlocksAt === null && next && next.dust <= balances.dust - 150 && next.echoes <= current.mastery.echoes);
    if (skill) await this.call('POST', `/roster/${creature.id}/skill`, { skillId: skill.id });
  }

  private async tryTrial(id: string) {
    const { evolutions } = await this.call<CreatureView>('GET', `/roster/${id}`);
    const path = evolutions.find(({ trial }) => trial && !trial.passed && trial.opensWith === null);
    if (!path) return;
    const creatureIds = [id, ...(await this.teamIds()).filter((other) => other !== id)].slice(0, 3);
    const { battle } = await this.fight(await this.call<BattleStep>('POST', `/roster/${id}/trial`, { targetSpeciesId: path.speciesId, creatureIds }), 'trial');
    this.rolls.trials += 1;
    this.note(`${path.trial!.name}: ${battle.winner === 0 ? 'won' : 'lost'}`, 0);
  }

  // The strongest of each role, then anyone
  private async team(): Promise<CreatureView[]> {
    const { creatures } = await this.call<RosterPage>('GET', '/roster?sort=power');
    const chosen = ROLES.flatMap((role) => creatures.find(({ species }) => species.role === role) ?? []);
    for (const creature of creatures) if (chosen.length < 3 && !chosen.includes(creature)) chosen.push(creature);
    return chosen;
  }
  private async teamIds() { return (await this.team()).map(({ id }) => id); }

  private async adventure() {
    const view = await this.call<AdventureView>('GET', '/adventure');
    for (const spoiler of findSpoilers(view)) this.problems.add(spoiler);
    return view;
  }

  private async fight(opening: BattleStep, place: string): Promise<BattleStep> {
    let step = opening;
    while (step.battle.winner === null) {
      const [row] = await this.world.db.select({ state: battles.state }).from(battles).where(eq(battles.id, step.battle.id));
      step = await this.call<BattleStep>('POST', `/battles/${step.battle.id}/actions`, { version: step.battle.version, action: this.policy(row!.state) });
    }
    const { units, mode, round, winner, rewards } = step.battle;
    const level = (side: number) => { const own = units.filter((unit) => unit.side === side); return own.reduce((sum, unit) => sum + unit.level, 0) / own.length; };
    this.fights.push({ mode, place, ...grownOf(await this.team()), won: winner === 0, rounds: round, team: level(0), foes: level(1), at: this.fights.length });
    if (!rewards) this.problems.add('a finished battle has no rewards');
    return step;
  }

  // As the page asks, and then as it plays everywhere else
  private async drill({ id }: PracticeView) {
    const { battle } = await this.call<BattleStep>('POST', `/practice/${id}/start`);
    let now = battle;
    while (now.winner === null) {
      const [row] = await this.world.db.select({ state: battles.state }).from(battles).where(eq(battles.id, now.id));
      const step = await this.firstTaken(now, now.drill?.asks ? litMoves(now) : [this.policy(row!.state)]);
      if (!step) return void this.problems.add(`the drill ${id} takes nothing it lights at "${now.drill?.title}"`);
      now = step.battle;
    }
    if (now.winner !== 0) this.problems.add(`the drill ${id} was lost`);
  }
  private async firstTaken({ id, version }: BattleView, moves: BattleAction[]): Promise<BattleStep | null> {
    for (const action of moves) {
      try { return await this.call<BattleStep>('POST', `/battles/${id}/actions`, { version, action }); }
      catch (error) { if (!String(error).includes('drill_step')) throw error; }
    }
    return null;
  }

  private async arena() {
    await this.fight(await this.call<BattleStep>('POST', '/battles', { mode: 'normal', creatureIds: await this.teamIds() }), 'arena');
  }

  // True when the Warden falls
  private async explore(island: IslandView): Promise<boolean> {
    this.rolls.expeditions += 1;
    this.expedition += 1;
    const camp = this.expedition % 3 === 0 ? null : (island.camps.at(-1) ?? null);
    let step = await this.call<AdventureStep>('POST', '/adventure/expeditions', { islandId: island.id, campId: camp, creatureIds: await this.teamIds() });
    const visits = new Map<string, number>();
    for (let moves = 0; moves < WANDER_LIMIT; moves++) {
      const { expedition, islands } = step.adventure;
      if (!expedition) return false;
      for (const spoiler of findSpoilers(step.adventure)) this.problems.add(spoiler);
      const map = islands.find(({ id }) => id === island.id)!;
      if (map.completed) {
        this.note(`${island.name} cleared`, average(expedition.team.map(({ level }) => level)));
        await this.call('POST', `/adventure/expeditions/${expedition.id}/leave`);
        return true;
      }
      if (expedition.choices.length) {
        const choice = expedition.choices[Math.floor(Math.random() * expedition.choices.length)]!;
        step = await this.call<AdventureStep>('POST', `/adventure/expeditions/${expedition.id}/choose`, { choiceId: choice.id });
        continue;
      }
      const target = nextStep(map, expedition.moves, visits, average(expedition.team.map(({ health }) => health / 100)));
      if (!target) { this.problems.add(`${island.id}: no way on from ${expedition.nodeId}`); await this.leave(expedition.id); return false; }
      visits.set(target, (visits.get(target) ?? 0) + 1);
      step = await this.call<AdventureStep>('POST', `/adventure/expeditions/${expedition.id}/move`, { nodeId: target });
      if (!step.battle) continue;
      const end = await this.fight(step.battle, `${island.id}/${target}`);
      const adventure = await this.adventure();
      if (end.battle.winner === 1) {
        this.rolls.wipes += 1;
        if (adventure.expedition) await this.leave(adventure.expedition.id);
        return false;
      }
      step = { adventure, battle: null, result: null };
      if (this.fights.length >= this.budget) { if (adventure.expedition) await this.leave(adventure.expedition.id); return false; }
    }
    const { expedition } = await this.adventure();
    if (expedition) await this.leave(expedition.id);
    this.problems.add(`${island.id}: wandered ${WANDER_LIMIT} moves without an end`);
    return false;
  }
  private leave(id: string) { return this.call('POST', `/adventure/expeditions/${id}/leave`); }

  private async climb(): Promise<boolean> {
    const { checkpoints } = await this.call<TowerView>('GET', '/tower');
    let { tower } = await this.call<TowerStep>('POST', '/tower/runs', { creatureIds: await this.teamIds(), floor: Math.max(...checkpoints) });
    while (tower.run) {
      if (tower.run.offers.length) {
        const boon = tower.run.offers[Math.floor(Math.random() * tower.run.offers.length)]!;
        ({ tower } = await this.call<TowerStep>('POST', `/tower/runs/${tower.run.id}/boon`, { boonId: boon.id }));
        continue;
      }
      const { battle } = await this.call<TowerStep>('POST', `/tower/runs/${tower.run.id}/climb`);
      await this.fight(battle!, `tower/${tower.run.next.floor}`);
      tower = await this.call<TowerView>('GET', '/tower');
    }
    this.note(`Tower run ends, best floor ${tower.best}`, 0);
    return false;
  }

  private async inspect() {
    let almanac = await this.call<AlmanacView>('GET', '/almanac');
    for (const problem of findNamedStrangers(almanac)) this.problems.add(problem);
    for (const { at } of almanac.milestones.filter(({ state }) => state === 'ready')) ({ almanac } = await this.call<MilestoneResult>('POST', '/almanac/milestones', { at }));
    for (const { id } of almanac.entries) for (const problem of findEarlyPages(await this.call<AlmanacPage>('GET', `/almanac/${id}`))) this.problems.add(problem);
    const { battle } = await this.call<ActiveBattleResponse>('GET', '/battles/active');
    if (battle) this.problems.add('a battle is still open at the end');
    const player = await this.call<PlayerView>('GET', '/player');
    for (const [resource, amount] of Object.entries(player.balances)) if (amount < 0) this.problems.add(`${resource} is negative`);
    this.note(`end: trainer ${player.trainerLevel}, almanac ${almanac.befriended}/${almanac.total}, dust ${player.balances.dust}, shards ${player.balances.shard}`, average((await this.team()).map(({ level }) => level)));
  }
}

export const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);

// First step of the shortest way to something useful
function nextStep(island: IslandView, moves: string[], visits: Map<string, number>, health: number): string | null {
  if (!moves.length) return null;
  const nodes = new Map(island.nodes.map((node) => [node.id, node]));
  const search = (wanted: (id: string) => boolean): string | null => {
    const seen = new Set(moves);
    let edge = [...moves].sort(() => Math.random() - 0.5).map((id) => ({ id, first: id }));
    while (edge.length) {
      const hit = edge.find(({ id }) => wanted(id));
      if (hit) return hit.first;
      edge = edge.flatMap(({ id, first }) => (nodes.get(id)?.exits ?? []).filter((next) => !seen.has(next) && seen.add(next)).map((next) => ({ id: next, first })));
    }
    return null;
  };
  const kind = (id: string) => nodes.get(id)?.kind;
  const fresh = (id: string) => !nodes.get(id)?.cleared && (visits.get(id) ?? 0) < 3;
  return (health < TIRED ? search((id) => kind(id) === 'camp') : null)
    ?? search((id) => fresh(id) && kind(id) !== 'warden')
    ?? search((id) => kind(id) === 'warden')
    ?? [...moves].sort((a, b) => (visits.get(a) ?? 0) - (visits.get(b) ?? 0))[0]!;
}
