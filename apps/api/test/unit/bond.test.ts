import { describe, expect, it } from 'vitest';
import type { CareAct } from '@hollowtide/contracts';
import { AFFINITY, CLOSE, DEVOTED, FRIENDLY, RANKS, rankOf, SOULBOUND, TOP_AFFINITY, type CareLog } from '../../src/content/affinity.js';
import { COMPANIONS, companionOf } from '../../src/content/companions.js';
import { NATURE_IDS } from '../../src/content/natures.js';
import { speciesNamed } from '../../src/content/species.js';
import { afterFight, afterLanding, grown } from '../../src/modules/bond/grow.js';
import { moodOf, wishesOf } from '../../src/modules/bond/mood.js';
import { reactTo, type Asked } from '../../src/modules/bond/react.js';
import { errandView, lookOf, sceneViews, talkOf, tastesOf, todaysCare } from '../../src/modules/bond/view.js';
import { dayOf } from '../../src/modules/journal/calendar.js';

const NOW = new Date('2026-12-26T12:00:00Z');
const steady = companionOf(speciesNamed('Brinepup'));
const shy = companionOf(speciesNamed('Strandelope'));
const other = <T>(from: T[], ...not: unknown[]) => from.find((value) => !not.includes(value))!;
const ask = (values: Partial<Asked> = {}): Asked =>
  ({ act: 'talk', companion: { ...steady, loves: 'play', dislikes: 'rest', nature: 'protective' }, affinity: 0, care: todaysCare({}, NOW), mood: 'hungry', wishes: [], favours: [], ...values });
const row = (species = 'Brinepup', affinity = 0, care: CareLog = {}) => ({ id: 'one', speciesId: speciesNamed(species).id, affinity, care, look: {}, memories: {} });

describe('how a Familiar takes it', () => {
  it('likes most things, loves one, and says no to another', () => {
    expect(reactTo(ask())).toMatchObject({ outcome: 'liked', gained: AFFINITY.care, wish: false, learned: [] });
    expect(reactTo(ask({ act: 'play' }))).toMatchObject({ outcome: 'loved', gained: AFFINITY.loved, learned: ['loves'] });
    expect(reactTo(ask({ act: 'rest' }))).toMatchObject({ outcome: 'disliked', gained: 0, learned: ['dislikes'], text: steady.refuses });
  });
  it('is won over by its favourite, even by an act it does not like', () => {
    const companion = { ...steady, dislikes: 'gift' as CareAct };
    expect(reactTo(ask({ companion, act: 'gift', item: steady.gift }))).toMatchObject({ outcome: 'loved', learned: ['gift'] });
    expect(reactTo(ask({ companion, act: 'gift', item: other(['ribbon', 'marble'] as const as never, steady.gift) }))).toMatchObject({ outcome: 'disliked', gained: 0 });
    expect(reactTo(ask({ act: 'feed', item: steady.food })).learned).toEqual(['food']);
  });
  it('gives nothing for the same act twice a day, however often', () => {
    let { care, gained } = reactTo(ask());
    expect(gained).toBe(AFFINITY.care);
    for (let i = 0; i < 20; i++) {
      const again = reactTo(ask({ care }));
      expect(again).toMatchObject({ outcome: 'bored', gained: 0, wish: false });
      ({ care } = again);
    }
    expect([care.acts!.talk, care.days!.talk]).toEqual([21, 1]);
    const tomorrow = reactTo(ask({ care: todaysCare(care, new Date(NOW.getTime() + 86_400_000)) }));
    expect([tomorrow.gained, tomorrow.care.days!.talk]).toEqual([AFFINITY.care, 2]);
  });
  it('lets a favourite dish be enjoyed again, for no points', () => {
    const { care } = reactTo(ask({ act: 'feed', item: steady.food }));
    expect(reactTo(ask({ act: 'feed', item: steady.food, care }))).toMatchObject({ outcome: 'loved', gained: 0 });
  });
  it('grants each wish once, for much more than anything else', () => {
    const granted = reactTo(ask({ wishes: ['talk'] }));
    expect(granted).toMatchObject({ wish: true, gained: AFFINITY.care + AFFINITY.wish });
    expect(reactTo(ask({ wishes: ['talk'], care: granted.care }))).toMatchObject({ wish: false, gained: 0 });
  });
  it('counts the mood and the tide', () => {
    expect(reactTo(ask({ mood: 'content' })).gained).toBe(AFFINITY.care + AFFINITY.suitsMood);
    expect(reactTo(ask({ favours: ['talk'] })).gained).toBe(AFFINITY.care + AFFINITY.favoured);
  });
  it('waits for a shy one, and is let in later', () => {
    const companion = { ...shy, dislikes: 'practise' as CareAct, loves: 'talk' as CareAct };
    const early = reactTo(ask({ companion, act: 'pet', wishes: ['pet'] }));
    expect(early).toMatchObject({ outcome: 'shy', gained: AFFINITY.warming, wish: false, text: shy.refuses });
    expect(reactTo(ask({ companion, act: 'pet', affinity: RANKS[FRIENDLY]!.at }))).toMatchObject({ outcome: 'liked', text: shy.acts.pet });
    expect(reactTo(ask({ companion, act: 'talk' })).outcome).toBe('loved');
  });
  it('remembers every taste it was fed', () => {
    const { care } = reactTo(ask({ act: 'feed', item: 'plum' }));
    expect(reactTo(ask({ act: 'feed', item: 'plum', care })).care.fed).toEqual({ sweet: 2 });
  });
});

describe('moods and wishes', () => {
  const ids = Array.from({ length: 300 }, (_, i) => `creature-${i}`);
  it('stay the same for three hours, and differ between two of a kind', () => {
    const mood = (id: string, at = NOW) => moodOf({ id, care: {} }, steady, at);
    for (const id of ids.slice(0, 50)) expect(mood(id, new Date(NOW.getTime() + 60_000))).toBe(mood(id));
    expect(new Set(ids.map((id) => mood(id))).size).toBeGreaterThan(2);
  });
  it('follow the nature', () => {
    const share = (nature: (typeof NATURE_IDS)[number], mood: string) => ids.filter((id) => moodOf({ id, care: {} }, { nature }, NOW) === mood).length;
    expect(share('sleepy', 'sleepy')).toBeGreaterThan(share('playful', 'sleepy') * 2);
    expect(share('playful', 'playful')).toBeGreaterThan(share('shy', 'playful'));
  });
  it('are shaken by a lost fight, and get over it', () => {
    const { values: { care } } = afterFight(row(), false, 1, NOW);
    const at = (minutes: number) => moodOf({ id: 'one', care }, steady, new Date(NOW.getTime() + minutes * 60_000));
    expect(at(1)).toBe('shaken');
    expect(at(45)).not.toBe('shaken');
    expect(moodOf({ id: 'one', care: afterFight(row(), true, 1, NOW).values.care }, steady, NOW)).toBe('proud');
  });
  it('asks for three different things a day, never for what it cannot stand', () => {
    for (const companion of Object.values(COMPANIONS)) for (let i = 0; i < 30; i++) {
      const wishes = wishesOf('one', companion, dayOf(new Date(NOW.getTime() + i * 86_400_000)));
      expect(new Set(wishes).size).toBe(3);
      expect(wishes).not.toContain(companion.dislikes);
    }
    expect(wishesOf('one', steady, dayOf(NOW))).toEqual(wishesOf('one', steady, dayOf(NOW)));
  });
});

describe('growing closer', () => {
  it('climbs six ranks and never comes back down', () => {
    expect(RANKS.map(({ at }) => rankOf(at))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(rankOf(TOP_AFFINITY * 10)).toBe(SOULBOUND);
    expect(rankOf(RANKS[1]!.at - 1)).toBe(0);
  });
  it('takes about two weeks of wishes to be Soulbound, so nobody has to grind', () => {
    const aDay = 3 * (AFFINITY.wish + AFFINITY.care) + 3 * AFFINITY.care + 3 * AFFINITY.win;
    expect(TOP_AFFINITY / aDay).toBeGreaterThan(7);
    expect(TOP_AFFINITY / aDay).toBeLessThan(15);
  });
  it('pays less for each win after the first few of a day, and then nothing', () => {
    let bonded = row();
    const gains = Array.from({ length: 15 }, () => {
      const { values, gained } = afterFight(bonded, true, 1, NOW);
      bonded = { ...bonded, ...values };
      return gained;
    });
    expect(gains).toEqual([...Array<number>(AFFINITY.fullWins).fill(AFFINITY.win), ...Array<number>(AFFINITY.winsCounted - AFFINITY.fullWins).fill(AFFINITY.laterWin), 0, 0, 0]);
    expect(afterFight(row(), false, 1, NOW).gained).toBe(0);
    expect(afterFight(row(), true, 1.5, NOW).gained).toBe(5);
  });
  it('is glad to be home once', () => {
    const home = steady.home;
    const first = afterLanding(row(), home);
    expect(first).toMatchObject({ gained: AFFINITY.home, values: { care: { learned: ['home'], visits: { [home]: 1 } } } });
    expect(afterLanding({ ...row(), ...first.values }, home).gained).toBe(0);
    expect(afterLanding(row(), other(['drybell', 'kiln'] as const as never, home)).gained).toBe(0);
  });
  it('starts its errand at Devoted, from where things stand', () => {
    const before = { ...row('Brinepup', RANKS[DEVOTED]!.at - 1), memories: { fights: 40, wins: 40, held: 9000, healed: 900, guards: 90, finishers: 90 } };
    expect(errandView(before, steady)).toBeNull();
    const { values, reached } = grown(before, 5);
    expect(reached).toBe(DEVOTED);
    expect(errandView({ ...before, ...values }, steady)).toMatchObject({ progress: 0, state: 'active' });
  });
});

describe('what is shown', () => {
  it('opens looks at their rank, worn at once except the voice', () => {
    const at = (rank: number, look = {}) => lookOf({ affinity: RANKS[rank]!.at, look });
    expect(at(FRIENDLY, { skin: true, accessory: true, voice: true })).toEqual({ accessory: false, voice: false, skin: false });
    expect(at(CLOSE)).toEqual({ accessory: true, voice: false, skin: false });
    expect(at(SOULBOUND)).toEqual({ accessory: true, voice: false, skin: true });
    expect(at(SOULBOUND, { skin: false, voice: true })).toEqual({ accessory: true, voice: true, skin: false });
  });
  it('keeps tastes and scenes to itself until they are earned', () => {
    expect(tastesOf(row(), steady)).toEqual({ food: null, gift: null, loves: null, dislikes: null, home: null });
    expect(tastesOf(row('Brinepup', 20), steady).food).toBe(steady.food);
    expect(sceneViews(row(), steady).map(({ lines }) => lines)).toEqual([null, null]);
    expect(sceneViews(row('Brinepup', RANKS[CLOSE]!.at), steady).map(({ lines }) => lines !== null)).toEqual([true, false]);
  });
  it('says more as it trusts more', () => {
    expect(RANKS.map(({ at }) => steady.talk.indexOf(talkOf(at, steady)))).toEqual([0, 1, 1, 2, 2, 3]);
  });
});
