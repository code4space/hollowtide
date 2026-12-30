import { describe, expect, it } from 'vitest';
import type { BattleAction, SleeperId } from '@hollowtide/contracts';
import { LULLABY } from '../../src/content/sleepers/axolullaby.js';
import { FURNACE } from '../../src/content/sleepers/fugurnace.js';
import { CLOCK } from '../../src/content/sleepers/horologgerhead.js';
import { TEMPEST } from '../../src/content/sleepers/tempesteel.js';
import { SLEEPERS } from '../../src/content/sleepers.js';
import { skillsFor } from '../../src/content/skills.js';
import { SPECIES } from '../../src/content/species.js';
import { conditionOf, placeOf, skillDef } from '../../src/engine/rules.js';
import { lessonOf } from '../../src/engine/sleepers/index.js';
import type { BattleState } from '../../src/engine/types.js';
import { act, attack, cast, defend, only, passRound, say, unit } from './combat-kit.js';
import { crew, descend, heal, mine, named, onceMoved, partIn, reach, run, see, untilTell, upNow } from './sleeper-kit.js';

const hit = attack('b0');
const AIMS = { enemy: () => 'b0', ally: (state: BattleState) => upNow(state).id, self: (state: BattleState) => upNow(state).id, team: (state: BattleState) => upNow(state).id, foes: () => 'b0' };
function knack(state: BattleState) {
  const { id } = upNow(state).skills[0]!;
  return cast(id, AIMS[skillDef(upNow(state), id)!.target](state));
}
const change = (state: BattleState, edit: (next: BattleState) => void) => { const next = structuredClone(state); edit(next); return next; };
const leadOf = (state: BattleState) => partIn(state, 'lead');
const damageTo = (state: BattleState, id: string, action: BattleAction = attack(id)) => only(act(state, action).events, 'damage').filter((event) => event.unit === id).reduce((sum, { amount }) => sum + amount, 0);
// Its Guard holds, and nobody is hurt by accident
const sturdy = (id: SleeperId) => change(descend(id).state, (next) => { for (const each of next.units) if (each.side === 1) Object.assign(each, { guard: 90, maxGuard: 90 }); });

describe('Axolullaby', () => {
  const lamps = (state: BattleState) => state.sleeper!.memo.lamps ?? LULLABY.lit;
  // Three with a skill that can be aimed at the great one
  const start = () => sturdy('axolullaby');
  it('lights a lamp for the same kind of move twice in a row', () => {
    const { state, events } = run(start(), hit, hit);
    expect(lamps(state)).toBe(LULLABY.lit + 1);
    expect(only(events, 'boss').at(-1)!.text).toContain('lamps are lit');
    expect(see(state).boss!.gauge).toMatchObject({ value: LULLABY.lit + 1, max: 3 });
  });
  it('puts one out for three different kinds in a row, and says what is still missing', () => {
    const two = run(start(), hit, defend).state;
    expect(see(two).boss!.notice).toContain('A third kind');
    const { state } = run(two, knack(two));
    expect(lamps(state)).toBe(LULLABY.lit - 1);
    expect(state.sleeper!.kept.tune).toBe('');
  });
  it('says that a new row begins, right after one was finished', () => {
    const two = run(start(), hit, defend).state;
    expect(see(two).boss!.sleeper!.row).toMatchObject({ value: 2, max: 3 });
    const boss = see(run(two, knack(two)).state).boss!;
    expect(boss.sleeper!.row).toMatchObject({ value: 0, max: 3 });
    expect(boss.notice).toMatch(/^A new row begins\. A skill again/);
  });
  it('names Good Night before it is raised, once every lamp is lit', () => {
    const state = change(run(start(), hit).state, (next) => { next.sleeper!.memo.lamps = 3; });
    expect(see(state).boss!.notice).toContain('Good Night comes next');
  });
  it('heals itself no more with a borrowed song than the one who sang it', () => {
    const isHeal = (skill: ReturnType<typeof skillDef>) => skill!.effects.some(({ kind }) => kind === 'heal');
    const second = reach(descend('axolullaby').state, 2);
    const singer = mine(second).find((each) => each.skills.some(({ id }) => isHeal(skillDef(each, id))))!;
    const { id, name, effects } = singer.skills.map(({ id: own }) => skillDef(singer, own)).find(isHeal)!;
    const share = effects.reduce((sum, effect) => sum + (effect.kind === 'heal' ? effect.share : 0), 0);
    const heard = change(second, (next) => {
      next.sleeper!.kept.heard = `${singer.id} ${id}`;
      Object.assign(leadOf(next), { maxHp: 80_000, hp: 30_000 });
      next.order = ['a0', partIn(next, 'dream').id, 'a1', 'a2', 'b0'].filter((each, i, all) => all.indexOf(each) === i);
      next.turn = 0;
    });
    const most = Math.round(singer.maxHp * share * LULLABY.repeats);
    expect(see(heard).boss!.sleeper!.marks.at(-1)!.text).toBe(`Will say back: ${name}, and heal it by ${most}`);
    const healed = only(act(heard, defend).events, 'heal').filter(({ unit: by }) => by === 'b0' || by === partIn(heard, 'dream').id);
    for (const { amount } of healed) expect(amount).toBeLessThanOrEqual(most * 1.5);
  });
  it('stays down for another round when nobody is left to strike', () => {
    const raised = untilTell(start(), 'goodNight');
    const last = change(raised, (next) => {
      next.sleeper!.kept.tune = 'attack defend';
      next.sleeper!.kept.last = 'defend';
      next.order = ['a1', 'a2', 'a0', 'b0'];
      next.turn = 2;
    });
    const { state, events } = act(last, knack(last));
    expect(only(events, 'skip').filter(({ unit: id }) => id === 'b0')).toHaveLength(1);
    expect(leadOf(state)).toMatchObject({ broken: true, intent: { action: { type: 'script' } } });
    const next = passRound(heal(state));
    expect(only(next.events, 'move').some(({ unit: id }) => id === 'b0')).toBe(true);
    expect(leadOf(next.state).broken).toBe(false);
  });
  it('does not count words from the captain', () => {
    const before = change(descend('axolullaby', { commands: ['brace'] }).state, (next) => { next.captains![0]!.resolve = 100; });
    const state = act(before, say('brace')).state;
    expect(state.sleeper!.kept.last).toBeUndefined();
  });
  it('says good night once enough lamps are lit, and everybody sleeps', () => {
    const raised = untilTell(start(), 'goodNight');
    expect(see(raised).boss!.omen).toMatchObject({ name: 'Good Night', progress: { max: LULLABY.kinds } });
    const { state, events } = passRound(passRound(heal(raised)).state);
    expect(named(events, 'goodNight').length + named(passRound(heal(raised)).events, 'goodNight').length).toBeGreaterThan(0);
    expect(state.sleeper!.done['landed:goodNight']).toBe(1);
  });
  it('loses the tune when three different kinds come while it draws breath', () => {
    let state = untilTell(start(), 'goodNight');
    state = change(state, (next) => { next.sleeper!.kept.tune = 'attack defend'; next.sleeper!.kept.last = 'defend'; });
    const { state: after, events } = act(state, knack(state));
    expect(only(events, 'answered')).toEqual([expect.objectContaining({ id: 'goodNight' })]);
    expect(leadOf(after)).toMatchObject({ broken: true, tell: null });
    expect(lamps(after)).toBe(LULLABY.lit);
  });
  it('needs one more pair after a right answer, even where two are enough', () => {
    const state = change(untilTell(change(reach(descend('axolullaby').state, 3), (next) => { next.sleeper!.memo.lamps = 2; }), 'goodNight'), (next) => {
      next.sleeper!.kept.tune = 'attack defend';
      next.sleeper!.kept.last = 'defend';
    });
    expect(LULLABY.lamps[3]).toBe(2);
    expect(lamps(act(state, knack(state)).state)).toBe(1);
  });
  it('dreams of the one who hurt it most, and says back the last skill', () => {
    const second = reach(descend('axolullaby').state, 2);
    const dream = partIn(second, 'dream');
    expect(dream.hp).toBeGreaterThan(0);
    const model = mine(second).find(({ name }) => dream.name === `Dream of ${name}`)!;
    expect(dream.speciesId).toBe(model.speciesId);
    expect(see(second).units.find(({ id }) => id === dream.id)).not.toHaveProperty('away');
    const heard = change(second, (next) => { next.sleeper!.kept.heard = `${model.id} ${model.skills[0]!.id}`; });
    expect(see(heard).boss!.sleeper!.marks.find(({ unit: id }) => id === dream.id)!.text).toMatch(/^Will say back: /);
    const first = passRound(heal(heard));
    const events = [...first.events, ...passRound(heal(first.state)).events];
    expect(named(events, model.skills[0]!.id).map(({ unit: id }) => id)).toContain(dream.id);
  });
  it('can say back every skill there is', () => {
    const second = reach(descend('axolullaby').state, 2);
    const dream = partIn(second, 'dream').id;
    for (const species of SPECIES) for (const { id, name } of skillsFor(species)) {
      const state = change(heal(second), (next) => {
        Object.assign(mine(next)[1]!, { speciesId: species.id, kit: species.kit, elements: species.elements, grown: species.grown });
        next.sleeper!.kept.heard = `${mine(next)[1]!.id} ${id}`;
        next.order = [mine(next)[0]!.id, dream, mine(next)[1]!.id, mine(next)[2]!.id, 'b0'];
        next.turn = 0;
      });
      const { state: after, events } = act(state, defend);
      expect(only(events, 'move').find(({ unit: by }) => by === dream), name).toMatchObject({ id, name: `Say It Back: ${name}` });
      for (const { hp, maxHp } of after.units) expect(hp >= 0 && hp <= maxHp, name).toBe(true);
    }
  });
  it('needs only two lamps in the end', () => expect(see(reach(descend('axolullaby').state, 3)).boss!.gauge).toMatchObject({ max: 2 }));
});

describe('Fugurnace', () => {
  const start = () => sturdy('fugurnace');
  const breathing = () => heal(untilTell(start(), 'glassStorm'));
  it('lets little through its glass, and much while it breathes in', () => {
    const state = change(breathing(), (next) => { for (const one of mine(next)) one.atk *= 40; });
    const shut = change(state, (next) => { leadOf(next).tell = null; });
    expect(damageTo(state, 'b0') / damageTo(shut, 'b0')).toBeCloseTo(FURNACE.wide / FURNACE.shut, 1);
    expect(see(shut).boss!.notice).toContain('shut');
  });
  it('bursts once it has lost enough in one breath', () => {
    const state = change(breathing(), (next) => { leadOf(next).tell!.taken = leadOf(next).maxHp * FURNACE.burst - 1; });
    const { state: after, events } = act(state, hit);
    expect(only(events, 'answered')).toEqual([expect.objectContaining({ id: 'glassStorm' })]);
    expect(leadOf(after)).toMatchObject({ broken: true, tell: null });
    expect(after.sleeper!.done['answered:glassStorm']).toBe(1);
  });
  it('shows how far it is from bursting', () => {
    const { state } = act(breathing(), hit);
    const { value, max } = see(state).boss!.omen!.progress!;
    expect(max).toBe(Math.round(leadOf(state).maxHp * FURNACE.burst));
    expect(value).toBeGreaterThan(0);
  });
  it('breathes out over everybody otherwise', () => {
    const { events } = passRound(breathing());
    const lost = only(events, 'damage').filter(({ source }) => source === 'boss');
    expect(new Set(lost.map(({ unit: id }) => id)).size).toBe(3);
  });

  function bottled() {
    let state = reach(descend('fugurnace').state, 2);
    for (let i = 0; i < 20 && !partIn(state, 'bubble').hp; i++) state = act(heal(state), defend).state;
    return heal(state);
  }
  const insideOf = (state: BattleState) => mine(state).find((each) => conditionOf(each, 'held'));
  it('has no bubble until it blows one, round whoever hurt it most', () => {
    const first = descend('fugurnace').state;
    expect(see(first).units.find(({ id }) => id === partIn(first, 'bubble').id)!.away).toBe(true);
    const state = bottled();
    expect(insideOf(state)).toBeTruthy();
    expect(see(state).boss!.sleeper!.marks).toEqual([expect.objectContaining({ icon: 'bubble', unit: insideOf(state)!.id })]);
  });
  it('gives the friend back when the bubble is broken, and cuts itself on the splinters', () => {
    const state = change(bottled(), (next) => { partIn(next, 'bubble').hp = 1; for (const each of mine(next)) each.atk = 3000; });
    const friend = insideOf(state)!;
    const { state: after, events } = act(state, attack(partIn(state, 'bubble').id));
    expect(insideOf(after)).toBeUndefined();
    expect(after.sleeper!.done.freed).toBe(1);
    expect(only(events, 'damage').find(({ unit: id, source }) => id === 'b0' && source === 'boss')!.amount).toBe(Math.round(leadOf(state).maxHp * FURNACE.splinters));
    expect(placeOf(after, unit(after, friend.id))).toBeLessThanOrEqual(after.turn + 1);
  });
  it('goes cold round whoever is left inside, and is gone', () => {
    let state = bottled();
    const friend = insideOf(state)!.id;
    const events = [];
    while (!named(events, 'coolOff').length) { const step = passRound(heal(state)); state = step.state; events.push(...step.events); }
    expect(only(events, 'damage').some(({ unit: id, source }) => id === friend && source === 'boss')).toBe(true);
    expect(partIn(state, 'bubble').hp).toBe(0);
    expect(insideOf(state)).toBeUndefined();
  });
  it('swallows the bubble again when only one is left by the time it blows', () => {
    const second = reach(descend('fugurnace').state, 2);
    const planned = change(second, (next) => {
      for (const each of mine(next).slice(1)) Object.assign(each, { hp: 0, fainted: true });
      leadOf(next).intent = { action: { type: 'script', move: 'blowBubble', target: 'a0' }, danger: 'medium' };
    });
    const { state, events } = passRound(planned);
    expect(only(events, 'boss').some(({ text }) => text.includes('swallows the bubble'))).toBe(true);
    expect(insideOf(state)).toBeUndefined();
    expect(partIn(state, 'bubble').hp).toBe(0);
  });
  it('never puts the last of you in a bottle', () => {
    let state = change(reach(descend('fugurnace').state, 2), (next) => { for (const each of mine(next).slice(1)) Object.assign(each, { hp: 0, fainted: true }); });
    for (let i = 0; i < 12; i++) { state = act(change(state, (next) => { mine(next)[0]!.hp = mine(next)[0]!.maxHp; }), defend).state; expect(insideOf(state)).toBeUndefined(); }
  });
});

describe('Tempesteel', () => {
  const start = () => sturdy('tempesteel');
  const boltOf = (state: BattleState) => state.sleeper!.memo.bolt!;
  const set = (state: BattleState, place: number) => change(state, (next) => { next.sleeper!.memo.bolt = place; });
  it('always goes last, however slow the team is, and says so for the next round as well', () => {
    const { state } = descend('tempesteel', { team: crew().map((each) => ({ ...each, spd: 1 })) });
    for (const each of [state, passRound(state).state]) {
      expect(placeOf(each, leadOf(each))).toBe(each.order.length - 1);
      expect(see(each).nextOrder.at(-1)).toBe('b0');
    }
  });
  it('hangs its lightning over a turn, never the first, and shows which', () => {
    for (let seed = 1; seed < 20; seed++) {
      const { state } = descend('tempesteel', { seed });
      expect(boltOf(state)).toBeGreaterThan(0);
      expect(boltOf(state)).not.toBe(placeOf(state, leadOf(state)));
      expect(see(state).boss!.sleeper!.marks).toEqual([expect.objectContaining({ icon: 'bolt', place: boltOf(state) })]);
    }
  });
  it('strikes whoever has that turn', () => {
    const state = set(start(), 1);
    const second = state.order[1]!;
    const { events } = act(state, hit);
    expect(only(events, 'damage').find(({ unit: id, source }) => id === second && source === 'boss')!.amount).toBe(Math.round(unit(state, second).maxHp * TEMPEST.bolt));
    expect(only(events, 'status').some(({ unit: id, kind }) => id === second && kind === 'shock')).toBe(true);
  });
  it('fells somebody at the start of their turn, and the fight goes on without them', () => {
    const weak = change(set(start(), 1), (next) => { const second = unit(next, next.order[1]!); second.hp = 5; });
    const second = weak.order[1]!;
    const { state, events } = act(weak, hit);
    expect(only(events, 'faint').map(({ unit: id }) => id)).toEqual([second]);
    expect(unit(state, second)).toMatchObject({ hp: 0, fainted: true });
    expect(upNow(state).id).not.toBe(second);
    expect(upNow(state).hp).toBeGreaterThan(0);
  });
  it('moves on by one with every Guard, up to its own turn, and brings it down', () => {
    const one = act(set(start(), 1), defend).state;
    expect(boltOf(one)).toBe(2);
    const two = act(one, defend).state;
    expect(boltOf(two)).toBe(3);
    const { state, events } = act(two, hit);
    expect(only(events, 'answered')).toEqual([expect.objectContaining({ id: 'lightning' })]);
    expect(state.sleeper!.done['answered:lightning']).toBe(1);
    expect(leadOf(state).broken).toBe(true);
    // Down for the whole next round, until its turn
    expect(state.round).toBe(2);
    expect(boltOf(state)).toBe(-1);
    const up = run(state, hit, hit, hit);
    expect(leadOf(up.state).broken).toBe(false);
    expect(named(up.events, 'coldCurrent').length + named(up.events, 'tailSnap').length).toBeGreaterThan(0);
  });
  it('comes for the team itself while its clouds are empty, and keeps the sky for later', () => {
    const calm = (state: BattleState, on: number) => change(state, (next) => { Object.assign(next.sleeper!.memo, { calm: on, bolt: -1, fork: -1 }); });
    const snap = (on: number) => {
      const { events } = onceMoved(calm(start(), on), 'tailSnap', defend);
      const from = events.findIndex((event) => event.t === 'move' && event.id === 'tailSnap');
      return only(events.slice(from), 'damage')[0]!.amount;
    };
    expect(snap(1)).toBeGreaterThan(snap(0) * 1.2);
    const third = change(calm(reach(start(), 3), 1), (next) => { next.sleeper!.memo.rest = 2; Object.assign(leadOf(next), { beat: 0, intent: null }); });
    expect(passRound(heal(third)).state.units.some(({ tell }) => tell?.move === 'wholeSky')).toBe(false);
  });
  it('shows what it will do on the turn it gets up again', () => {
    const { state } = run(set(start(), 3), hit, hit, hit);
    const down = state.round === 1 ? act(state, hit).state : state;
    expect(leadOf(down)).toMatchObject({ broken: true });
    const lead = see(down).units.find(({ id }) => id === 'b0')!;
    expect(lead.intent).toMatchObject({ label: expect.any(String), text: expect.any(String) });
    expect(see(down).boss!.notice).toContain('gets up on its own turn');
    const { events } = run(down, hit, hit, hit);
    expect(only(events, 'move').find(({ unit: id }) => id === 'b0')!.name).toBe(lead.intent!.label);
  });
  it('lets the lightning go out over the sea when it is led too far', () => {
    const state = change(set(start(), 3), (next) => { next.order = ['a0', 'b0', 'a1', 'a2']; next.turn = 0; });
    expect(boltOf(act(state, defend).state)).toBe(-1);
  });
  it('is hard to reach in the clouds, until it is brought down', () => {
    const up = change(reach(descend('tempesteel').state, 2), (next) => { for (const each of mine(next)) each.atk = 400; });
    const down = change(up, (next) => { leadOf(next).broken = true; });
    expect(damageTo(down, 'b0') / damageTo(up, 'b0')).toBeCloseTo(1.4 / TEMPEST.aloft, 1);
  });
  it('has two bolts in the end', () => {
    const state = passRound(heal(reach(descend('tempesteel').state, 3))).state;
    expect(see(state).boss!.sleeper!.marks.filter(({ icon }) => icon === 'bolt').length).toBeLessThanOrEqual(2);
    expect(TEMPEST.bolts[3]).toBe(2);
  });
});

describe('Horologgerhead', () => {
  const start = () => sturdy('horologgerhead');
  const rounds = (from: BattleState, count: number) => { let state = from; const events = []; for (let i = 0; i < count; i++) { const step = passRound(state); state = step.state; events.push(...step.events); } return { state, events }; };
  it('turns all health back after four rounds, the fallen as well', () => {
    const state = change(start(), (next) => { leadOf(next).hp -= 500; Object.assign(unit(next, 'a2'), { hp: 0, fainted: true }); });
    const { state: after, events } = rounds(state, CLOCK.rounds[1]);
    expect(only(events, 'rewind')).toHaveLength(1);
    expect(leadOf(after).hp).toBe(leadOf(after).maxHp);
    expect(unit(after, 'a2')).toMatchObject({ hp: unit(after, 'a2').maxHp, fainted: false });
    expect(after.sleeper!.done).toMatchObject({ turnedBack: 1, broughtBack: 1 });
    expect(after.order).toContain('a2');
  });
  it('brings nobody back a second time', () => {
    const fallen = (state: BattleState) => change(state, (next) => { Object.assign(unit(next, 'a2'), { hp: 0, fainted: true }); });
    const once = rounds(fallen(start()), CLOCK.rounds[1]).state;
    expect(unit(once, 'a2').hp).toBeGreaterThan(0);
    const twice = rounds(fallen(once), CLOCK.rounds[1]);
    expect(only(twice.events, 'rewind').flatMap(({ units }) => units.map(({ unit: id }) => id))).not.toContain('a2');
    expect(unit(twice.state, 'a2').hp).toBe(0);
  });
  it('names itself as the reason once it gave much of its health back', () => {
    const state = change(start(), (next) => { leadOf(next).hp -= 500; });
    const after = rounds(state, CLOCK.rounds[1]).state;
    expect(after.sleeper!.memo.given).toBe(500);
    expect(lessonOf(after)).toBeNull();
    const much = change(after, (next) => { next.sleeper!.memo.given = Math.round(leadOf(next).maxHp * 0.6); });
    expect(lessonOf(much)).toMatchObject({ move: 'turnBack', text: expect.stringContaining('in 1 strike.') });
  });
  it('leaves whoever came back in the meantime on their feet', () => {
    const state = change(start(), (next) => { next.sleeper!.memo['then:a2'] = 0; unit(next, 'a2').hp = 900; });
    const { state: after, events } = rounds(state, CLOCK.rounds[1]);
    expect(only(events, 'rewind')[0]?.units.map(({ unit: id }) => id) ?? []).not.toContain('a2');
    expect(unit(after, 'a2').hp).toBeGreaterThan(0);
  });
  it('shows how much it would get back, and says so one round ahead', () => {
    const state = change(start(), (next) => { leadOf(next).hp -= 500; });
    expect(see(state).boss!.sleeper!.ghost).toBe(leadOf(state).maxHp);
    expect(see(state).boss!.omen).toBeNull();
    const late = rounds(state, CLOCK.rounds[1] - 1).state;
    expect(see(late).boss!).toMatchObject({ omen: { name: 'Turn Back', roundsLeft: 1 }, gauge: { value: 3, max: 4 } });
  });
  it('loses more Guard to every hit just before it strikes', () => {
    const chipped = (state: BattleState) => { const next = act(state, hit).state; return leadOf(state).guard - leadOf(next).guard; };
    const early = start();
    const late = rounds(early, CLOCK.rounds[1] - 1).state;
    expect(chipped(late) - chipped(early)).toBe(CLOCK.opens);
  });
  it('stops when its Guard breaks, and keeps what was done', () => {
    const state = change(rounds(start(), CLOCK.rounds[1] - 1).state, (next) => { Object.assign(leadOf(next), { guard: 1, hp: leadOf(next).hp - 700 }); });
    const { state: broken, events } = act(state, hit);
    expect(only(events, 'answered')).toEqual([expect.objectContaining({ id: 'turnBack' })]);
    expect(see(broken).boss!).toMatchObject({ gauge: null, omen: null, sleeper: { ghost: null } });
    const later = rounds(broken, 2);
    expect(only(later.events, 'rewind')).toEqual([]);
    expect(leadOf(later.state).hp).toBeLessThan(leadOf(later.state).maxHp - 600);
    expect(see(later.state).boss!.sleeper!.ghost).toBe(later.state.sleeper!.memo['then:b0']);
  });
  it('does not turn back past a new phase', () => {
    const second = reach(descend('horologgerhead').state, 2);
    expect(second.sleeper!.memo['then:b0']).toBe(leadOf(second).hp);
    expect(only(rounds(heal(second), 4).events, 'phase')).toEqual([]);
  });
  it('changes the weather every round in the second phase, and names the next', () => {
    let state = reach(descend('horologgerhead').state, 2);
    const seen = new Set<string>();
    for (let i = 0; i < 3; i++) { state = passRound(heal(state)).state; seen.add(state.weather!.id); }
    expect(seen.size).toBe(3);
    expect(see(state).boss!.notice).toContain('Next sky:');
  });
  it('leaves a sky alone that holds from the first round to the last', () => {
    let state = reach(descend('horologgerhead', { twist: 'moonless' }).state, 2);
    for (let i = 0; i < 3; i++) {
      state = passRound(heal(state)).state;
      expect(state.weather!.id).toBe('longDusk');
      expect(see(state).boss!.notice).not.toContain('Next sky');
    }
    expect(reach(state, 3).weather!.id).toBe('longDusk');
  });
  it('counts moves in the end, and strikes twelve', () => {
    const third = change(reach(descend('horologgerhead').state, 3), (next) => { Object.assign(leadOf(next), { guard: 90, maxGuard: 90 }); });
    let state = third;
    for (let i = 0; i < 3; i++) state = act(heal(state), defend).state;
    expect(state.sleeper!.memo.strokes).toBe(3);
    const raised = untilTell(third, 'twelfthStroke');
    expect(raised.sleeper!.memo.strokes).toBeGreaterThanOrEqual(CLOCK.warns);
    expect(see(raised).boss!.notice).toContain('hand is up');
    const { events, state: after } = passRound(heal(raised));
    expect(named(events, 'twelfthStroke')).toHaveLength(1);
    expect(only(events, 'rewind')).toEqual([]);
    expect(after.sleeper!.memo.strokes).toBeLessThan(CLOCK.warns);
  });
});

describe('every one of them', () => {
  it.each(SLEEPERS.map(({ id }) => id))('%s fells nobody at full health with a blow it did not raise', (id) => {
    let state = descend(id).state;
    for (let i = 0; i < 18 && state.winner === null; i++) {
      const before = change(heal(state), (next) => { for (const each of next.units) if (each.side === 1) each.atk = 5000; });
      const raised = before.units.some(({ tell }) => tell);
      const { state: after, events } = act(before, defend);
      if (!raised) for (const { unit: by, amount, crit } of only(events, 'damage').filter(({ unit: hurt }) => hurt.startsWith('a'))) expect(amount, by).toBeLessThanOrEqual(unit(before, by).maxHp * (crit ? 0.95 : 0.7));
      state = after;
    }
  });
  it.each(SLEEPERS.map(({ id }) => id))('%s shows no move of a phase that is still to come', (id) => {
    const { state } = descend(id);
    const shown = see(state).units.find(({ id: unitId }) => unitId === 'b0')!.skills.map(({ name }) => name);
    const { cycles, moves } = SLEEPERS.find((def) => def.id === id)!;
    const later = cycles.lead!.slice(1).flat().filter((move) => !cycles.lead![0]!.includes(move)).map((move) => moves[move]!.skill.name);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.filter((name) => later.includes(name))).toEqual([]);
  });
  it('is not said to fall where the next phase will stop the blow', () => {
    const state = change(descend('fugurnace').state, (next) => { for (const each of mine(next)) each.atk = 90_000; });
    const [row] = see(state).forecast.filter(({ target, action }) => target === 'b0' && action === 'attack');
    expect(row).toMatchObject({ fells: false, holds: true });
    expect(leadOf(act(state, hit).state).hp).toBeGreaterThan(0);
  });
});

describe('every rule', () => {
  it.each(SLEEPERS.map(({ id }) => id))('%s plays the same fight again from the same seed, and always comes to an end', (id) => {
    const play = () => {
      let { state } = descend(id, { depth: 2, seed: 31 });
      const plan = [hit, defend, hit, hit, defend];
      for (let i = 0; state.winner === null; i++) {
        expect(i).toBeLessThan(900);
        state = act(state, plan[i % plan.length]!).state;
        for (const { hp, maxHp } of state.units) expect(hp >= 0 && hp <= maxHp).toBe(true);
        see(state);
      }
      return state;
    };
    expect(play()).toEqual(play());
  });
});
