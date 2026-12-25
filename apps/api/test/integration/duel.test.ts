import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BattleView, CreatureView, DuelStep, DuelView } from '@hollowtide/contracts';
import { KITS } from '../../src/content/kits.js';
import { PASSIVES } from '../../src/content/skills.js';
import type { KitId } from '../../src/content/roster.js';
import { counters, creatures, ledger } from '../../src/db/schema.js';
import { findSecrets } from '../../scripts/bots/leaks.js';
import { openArena, until, type Arena, type Entrant } from './duel-kit.js';

let arena: Arena;
beforeAll(async () => { arena = await openArena(); });
afterAll(() => arena.close());

const pair = async () => {
  const [a, b] = [await arena.enter(), await arena.enter()];
  return { a, b, duel: await arena.meet(a, b) };
};
// The same moment, seen from either seat. A stored hit stays private
const board = ({ battle }: DuelView) => ({
  version: battle.version, round: battle.round, activeUnit: battle.activeUnit, order: battle.order,
  units: battle.units.map(({ id, hp, barrier, guard, status, conditions, effects: { nextHit: _, ...effects } }) => ({ id, hp, barrier, guard, status, conditions, effects })),
});

describe('a duel between two players', () => {
  it('plays to the end, with both screens on the same battle', async () => {
    const { a, b } = await pair();
    const opening = [a, b].map((player) => player.steps()[0]!);
    for (const step of opening) expect(step).toMatchObject({ opening: { mode: 'duel', version: 0 }, duel: { kind: 'friendly', counted: false, result: null } });
    let over = false;
    for (let i = 0; !over && i < 400; i++) {
      const { player, duel } = await arena.turnOf(a, b);
      const { status, body } = await player.act(duel);
      expect(status).toBe(200);
      over = body.duel.result !== null;
    }
    const [mine, theirs] = [(await a.current())!, (await b.current())!];
    expect(board(mine)).toEqual(board(theirs));
    expect(mine).toMatchObject({ result: { ending: 'battle', ratingChange: 0 }, turnLeft: null });
    expect([mine.battle.winner, theirs.battle.winner].sort()).toEqual([0, 1]);
    expect(mine.battle.round).toBeLessThanOrEqual(mine.roundLimit);

    await until(() => [a, b].every((player) => player.steps().at(-1)?.duel.result), 'both to hear the end');
    for (const player of [a, b]) {
      const versions = player.steps().map(({ duel }) => duel.battle.version);
      expect(versions).toEqual(versions.map((_, index) => index));
    }
  });

  it('fields every driftkin at the same level and total strength', async () => {
    const [fresh, veteran] = [await arena.enter(), await arena.enter(true, [])];
    for (const name of ['Brinepup', 'Dewmote', 'Slagbuck']) {
      veteran.team.push((await arena.game.give(veteran.id, name, { level: 90, star: 5, temperament: 'hale' })).id);
    }
    const { units } = (await arena.meet(fresh, veteran)).battle;
    const strength = (wanted: number) => units.filter(({ side }) => side === wanted).map(({ name, level, maxHp, maxGuard }) => ({ name, level, maxHp, maxGuard }));
    expect(strength(0)).toEqual(strength(1));
    expect(units.every(({ level }) => level === 50)).toBe(true);
  });

  it('never sends what the opponent keeps to themself', async () => {
    const { a, b } = await pair();
    for (let i = 0; i < 6; i++) {
      const { player, duel } = await arena.turnOf(a, b);
      const active = duel.battle.units.find(({ id }) => id === duel.battle.activeUnit)!;
      const skill = active.skills.find(({ cooldownLeft, target }) => cooldownLeft === 0 && target === 'enemy');
      const target = duel.battle.units.find(({ side, hp }) => side === 1 && hp > 0)!.id;
      await player.act(duel, skill && i % 2 ? { type: 'skill', skillId: skill.id, target } : undefined);
    }
    await until(() => [a, b].every((player) => player.steps().at(-1)!.duel.battle.version === 6), 'every step');
    for (const [viewer, rival] of [[a, b], [b, a]] as const) {
      const used = new Set(rival.steps().flatMap(({ events, duel }) => events.flatMap((event) => (event.t === 'move' && duel.battle.units.find(({ id }) => id === event.unit)!.side === 0 ? [event.name] : []))));
      expect(findSecrets(viewer.heard)).toEqual([]);
      expect(findSecrets(await viewer.current())).toEqual([]);
      expect(JSON.stringify(viewer.heard)).not.toContain(rival.id);
      for (const { duel, opening } of viewer.steps()) {
        for (const unit of [...duel.battle.units, ...(opening?.units ?? [])].filter(({ side }) => side === 1)) {
          expect(unit).toMatchObject({ items: [], finisher: null, intent: null });
          for (const { name } of unit.skills) expect(used).toContain(name);
        }
      }
      const own = viewer.steps()[0]!.duel.battle.units.filter(({ side }) => side === 0);
      expect(own.every(({ items, finisher, skills }) => items.length && finisher && skills.length)).toBe(true);
    }
  });
});

const rivalsIn = ({ units }: BattleView) => units.filter(({ side }) => side === 1);
const boardsOf = ({ duel, opening }: DuelStep) => [duel.battle, ...(opening ? [opening] : [])];

describe('what a rival gives away', () => {
  it('is no trait before it has worked, on any screen', async () => {
    const { a, b } = await pair();
    for (let i = 0; i < 40; i++) {
      const { player, duel } = await arena.turnOf(a, b);
      const { body } = await player.act(duel);
      if (body.duel.result) break;
    }
    const last = (await a.current())!.battle.version;
    await until(() => [a, b].every((player) => player.steps().at(-1)!.duel.battle.version === last), 'every step');
    for (const viewer of [a, b]) {
      const shown = new Set<string>();
      for (const step of viewer.steps()) {
        for (const event of step.events) if (event.t === 'trait') shown.add(event.unit);
        for (const unit of boardsOf(step).flatMap(rivalsIn)) {
          if (!shown.has(unit.id)) expect(unit.trait, unit.name).toBeNull();
          expect(unit.passive).toEqual(PASSIVES[unit.role]);
          expect(unit.effects.nextHit).toBeNull();
        }
        for (const unit of step.duel.battle.units.filter(({ side }) => side === 0)) expect(unit.trait).not.toBeNull();
      }
    }
  });

  it('is no stored hit, while its owner reads it', async () => {
    const { a, b, duel } = await pair();
    await arena.rig(duel.id, ({ units }) => { for (const unit of units) unit.next = { power: 0.5, crit: true, guard: 1, hits: 0 }; });
    const { player, duel: now } = await arena.turnOf(a, b);
    await player.act(now, { type: 'defend' });
    await until(() => [a, b].every((each) => each.steps().at(-1)!.duel.battle.version === 1), 'the step');
    for (const viewer of [a, b]) for (const { battle } of [viewer.steps().at(-1)!.duel, (await viewer.current())!]) {
      expect(rivalsIn(battle).map(({ effects }) => effects.nextHit)).toEqual([null, null, null]);
      expect(battle.units.filter(({ side, effects }) => side === 0 && effects.nextHit)).toHaveLength(3);
    }
  });

  it('is who covers whom, which both saw happen', async () => {
    const { a, b, duel } = await pair();
    await arena.rig(duel.id, ({ units }) => { for (const side of [0, 1]) { const [first, second] = units.filter((unit) => unit.side === side); first!.covering = second!.id; } });
    const covers = async (player: Entrant) => (await player.current())!.battle.units.map(({ id, effects }) => [id, effects.coveredBy]);
    expect((await covers(a)).filter(([, by]) => by)).toHaveLength(2);
    expect(await covers(a)).toEqual(await covers(b));
  });

  it('is no forecast, and nothing inside the forecast of the other', async () => {
    const { a, b, duel } = await pair();
    const { player, other, duel: mine } = await arena.turnOf(a, b);
    expect(mine.battle.forecast.length).toBeGreaterThan(0);
    expect((await other.current())!.battle.forecast).toEqual([]);
    const active = mine.battle.units.find(({ id }) => id === mine.battle.activeUnit)!;
    const known = ['attack', 'finisher', ...active.skills.map(({ id }) => id)];
    const rivals = rivalsIn(mine.battle).map(({ id }) => id);
    for (const { action, target } of mine.battle.forecast) { expect(known).toContain(action); expect(rivals).toContain(target); }

    // A hidden trait may not change a single number
    const forecastAgainst = async (kit: KitId, traitShown: boolean) => {
      await arena.rig(duel.id, ({ units }) => { for (const unit of units) if (rivals.includes(unit.id)) Object.assign(unit, { kit, traitShown }); });
      return JSON.stringify((await player.current())!.battle.forecast);
    };
    const kits = Object.keys(KITS) as KitId[];
    const [hidden, shown] = [new Set<string>(), new Set<string>()];
    for (const kit of kits) { hidden.add(await forecastAgainst(kit, false)); shown.add(await forecastAgainst(kit, true)); }
    expect(hidden.size).toBe(1);
    expect(shown.size).toBeGreaterThan(1);
  });

  it('is nothing about itself in the rewards, and a duel teaches a driftkin nothing', async () => {
    const [a, b] = [await arena.enter(), await arena.enter()];
    // Prize dust is fair, so costs may move
    const lookAt = async (player: Entrant) => Promise.all(player.team.map(async (id) => {
      const { evolutions, ...rest } = (await player.call<CreatureView>('GET', `/roster/${id}`)).body;
      return { ...rest, needs: evolutions.flatMap(({ needs }) => needs.filter(({ kind }) => kind !== 'dust')) };
    }));
    const before = [await lookAt(a), await lookAt(b)];
    await arena.meet(a, b, 'ranked');
    const { won, lost } = await arena.finish(a, b);
    expect(won.battle.rewards!.balances).not.toEqual({});
    for (const { battle } of [won, lost]) expect(battle.rewards).toMatchObject({ summary: [], stirring: [], creatures: [], exiled: null });
    for (const player of [a, b]) for (const { duel } of player.steps()) expect(duel.battle.rewards?.stirring ?? []).toEqual([]);

    expect([await lookAt(a), await lookAt(b)]).toEqual(before);
    const { db } = arena.game;
    for (const { memories } of await db.select().from(creatures).where(inArray(creatures.id, [...a.team, ...b.team]))) expect(memories).toEqual({});
    for (const player of [a, b]) {
      expect((await db.select().from(counters).where(eq(counters.playerId, player.id))).filter(({ key }) => !key.startsWith('kin:'))).toEqual([]);
      expect((await db.select().from(ledger).where(eq(ledger.playerId, player.id))).filter(({ source }) => !['welcome', 'duel'].includes(source))).toEqual([]);
    }
  });
});

describe('the server decides', () => {
  it('refuses illegal moves and leaves the battle as it was', async () => {
    const { a, b } = await pair();
    const { player, other, duel } = await arena.turnOf(a, b);
    const ownUnit = duel.battle.units.find(({ side }) => side === 0)!.id;
    const foe = duel.battle.units.find(({ side }) => side === 1)!.id;
    const outsider = await arena.enter(false);
    const mirrored = (await other.current())!;
    const attempts = [
      [await player.act(duel, { type: 'attack', target: ownUnit }), 422],
      [await player.act(duel, { type: 'finisher', target: foe }), 422],
      [await player.act(duel, { type: 'skill', skillId: 'no-such-skill', target: foe }), 422],
      [await other.act(mirrored, { type: 'defend' }), 422],
      [await player.act({ ...duel, battle: { ...duel.battle, version: 7 } }, { type: 'defend' }), 409],
      [await outsider.act(duel, { type: 'defend' }), 404],
      [await outsider.call('POST', `/duels/${duel.id}/forfeit`), 404],
      [await player.call('POST', `/duels/${duel.id}/actions`, { version: 0, action: { type: 'defend' }, winner: 0 }), 400],
    ] as const;
    expect(attempts.map(([{ status }]) => status)).toEqual(attempts.map(([, wanted]) => wanted));
    expect(board((await a.current())!)).toEqual(board(duel));
  });

  it('plays only one of two answers sent at once', async () => {
    const { a, b } = await pair();
    const { player, duel } = await arena.turnOf(a, b);
    const replies = await Promise.all([player.act(duel), player.act(duel), player.act(duel)]);
    expect(replies.map(({ status }) => status).sort()).toEqual([200, 409, 409]);
    expect((await a.current())!.battle.version).toBe(1);
  });

  it('gives the win to the other player on a forfeit', async () => {
    const { a, b, duel } = await pair();
    const { status, body } = await b.call('POST', `/duels/${duel.id}/forfeit`);
    expect(status).toBe(200);
    expect(body.duel).toMatchObject({ result: { ending: 'forfeit' }, battle: { winner: 1 } });
    await until(() => a.steps().at(-1)!.duel.result, 'the news');
    expect(a.steps().at(-1)).toMatchObject({ duel: { result: { ending: 'forfeit' }, battle: { winner: 0 } }, events: [{ t: 'end', winner: 0 }] });
    expect(await a.call('POST', `/duels/${duel.id}/forfeit`)).toMatchObject({ status: 409, body: { error: { code: 'duel_over' } } });
    expect(await a.act(duel)).toMatchObject({ status: 409, body: { error: { code: 'duel_over' } } });
  });
});

describe('coming back', () => {
  it('finds the same battle after a lost connection', async () => {
    const { a, b } = await pair();
    for (let i = 0; i < 3; i++) {
      const { player, duel } = await arena.turnOf(a, b);
      await player.act(duel);
    }
    const before = (await a.current())!;
    await a.leave();
    const seen = await until(() => b.steps().find(({ duel }) => duel.opponentAway !== null), 'the absence');
    expect(seen).toMatchObject({ events: [], duel: { battle: { version: 3 } } });
    await a.connect();
    expect((await a.current())!.battle).toEqual(before.battle);
    await until(() => b.steps().at(-1)!.duel.opponentAway === null, 'the return');
    const { player, duel } = await arena.turnOf(a, b);
    expect((await player.act(duel)).status).toBe(200);
  });

  it('finds the same battle after the server restarts', async () => {
    const { a, b } = await pair();
    const { player, duel } = await arena.turnOf(a, b);
    await player.act(duel);
    const [mine, theirs] = [(await a.current())!, (await b.current())!];
    await arena.restart();
    await Promise.all([a.connect(), b.connect()]);
    expect((await a.current())!.battle).toEqual(mine.battle);
    expect((await b.current())!.battle).toEqual(theirs.battle);
    expect((await a.current())!.turnLeft).toBeGreaterThan(50_000);
    const next = await arena.turnOf(a, b);
    expect((await next.player.act(next.duel)).status).toBe(200);
  });
});
