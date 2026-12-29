import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AffinityRank, ApproachView, Charm, MasteryRank, NatureId, PlaceId, Press, RingView, Tier, Touch } from '@hollowtide/contracts';
import { BAIT, CHARMS, decoysFor, glowFor, HOLDS, MANNERS, ringsFor, STARTLED, TIERS, VERSES } from '../../src/content/capture.js';
import { NATURES } from '../../src/content/natures.js';
import { placeNamed, PLACE_IDS } from '../../src/content/places.js';
import { roll } from '../../src/engine/rng.js';
import { completed, drawApproach, glowOfKin, judgeTouches, mendedOf, qualityOf, steadyTouches } from '../../src/modules/gacha/approach.js';
import { chancesFor, offerChance } from '../../src/modules/gacha/odds.js';
import { average } from './combat-kit.js';

interface Case { name: string; rings: RingView[]; touches: Press[]; charm: Charm; verdicts: Touch[]; quality: number; mended: number | null }
const CASES = JSON.parse(readFileSync(new URL('../../../../packages/contracts/fixtures/approach.json', import.meta.url), 'utf8')) as Case[];
const NATURE_IDS = Object.keys(NATURES) as NatureId[];
const WITH_RINGS = CHARMS.filter((charm) => !BAIT[charm].sure);
const seeded = (seed: number) => { const holder = { rng: seed }; return () => roll(holder); };
const SEEDS = Array.from({ length: 12 }, (_, i) => i * 7919 + 1);
// A stranger, and somebody whose family could not be closer
const GLOWS = [1, glowOfKin(5, 1)];

// What the browser is tested against as well
describe('the shared cases', () => {
  it.each(CASES)('$name', ({ rings, touches, charm, verdicts, quality, mended }) => {
    const judged = judgeTouches({ rings }, touches);
    expect(judged).toEqual(verdicts);
    expect(mendedOf(judged, charm)).toBe(mended);
    expect(qualityOf(judged, charm)).toBeCloseTo(quality, 10);
  });
  it('cover every verdict and every charm', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(CASES.flatMap(({ verdicts }) => verdicts))).toEqual(new Set(['perfect', 'good', 'missed', 'startled', 'ignored']));
    expect(new Set(CASES.map(({ charm }) => charm))).toEqual(new Set(CHARMS));
    expect(new Set(CASES.map(({ name }) => name)).size).toBe(CASES.length);
  });
});

// Whoever meets every real ring, and lets go where a long one ends
const flawless = ({ rings }: ApproachView): Press[] => rings.filter(({ decoy }) => !decoy).map(({ meets, hold }) => (hold === null ? meets : [meets, meets + hold]));
interface About { nature: NatureId; tier: Tier; charm: Charm; place: PlaceId }
const allRings = (check: (view: ApproachView, about: About, random: () => number) => void, natures = NATURE_IDS) => {
  for (const place of PLACE_IDS) for (const kinGlow of GLOWS) for (const nature of natures) for (const tier of TIERS) for (const charm of WITH_RINGS) for (const seed of SEEDS) {
    const random = seeded(seed);
    check(drawApproach(random, charm, tier, nature, { place, kinGlow }), { nature, tier, charm, place }, random);
  }
};
// The Stair asks for one more, from tier 3
const longAt = (place: PlaceId, tier: Tier) => HOLDS[tier].reduce((sum, holds) => sum + holds, 0) + (tier >= 3 ? placeNamed(place).rings.holds : 0);
describe('the rings that are drawn', () => {
  it.each(NATURE_IDS)('of a %s guest are as many as the tier says, and the first one is never false', (nature) => {
    allRings(({ rings }, { tier }) => {
      const manner = MANNERS[nature];
      expect(rings.filter(({ decoy }) => decoy)).toHaveLength(decoysFor(manner, tier));
      expect(rings.filter(({ decoy }) => !decoy)).toHaveLength(ringsFor(tier));
      expect(rings[0]!.decoy).toBe(false);
      for (const { pace } of rings) expect(pace).toBe(manner.pace);
    }, [nature]);
  });
  it('leave time to see each one, and for a hand to come back', () => {
    allRings(({ rings, length }, { nature }) => {
      expect(length).toBeLessThan(60_000);
      for (const [i, ring] of rings.entries()) {
        expect(ring.opens).toBeGreaterThanOrEqual(0);
        expect(ring.meets - ring.opens).toBeGreaterThanOrEqual(1000);
        // Decoys count, for a hand has to stop for them
        if (i) expect(ring.meets - rings[i - 1]!.meets, nature).toBeGreaterThanOrEqual(300);
      }
      const real = rings.filter(({ decoy }) => !decoy);
      for (const [i, ring] of real.entries()) if (i) expect(ring.meets - real[i - 1]!.meets).toBeGreaterThanOrEqual(300);
      expect(length).toBeGreaterThan(rings.at(-1)!.meets + rings.at(-1)!.good);
    });
  });
  it('never share a moment, so a touch belongs to one ring', () => {
    allRings(({ rings }, { nature, tier, charm }) => {
      for (const [i, ring] of rings.entries()) if (i) expect(ring.meets - ring.good, `${nature} ${tier} ${charm}`).toBeGreaterThan(rings[i - 1]!.meets + (rings[i - 1]!.hold ?? 0) + rings[i - 1]!.good);
    });
  });
  it('glow less the rarer the guest, and wider for better bait', () => {
    const glowOf = (charm: Charm, tier: Tier) => drawApproach(seeded(1), charm, tier, 'sleepy').rings[0]!;
    for (const tier of TIERS) {
      expect(glowOf('reed', tier)).toMatchObject(glowFor(tier));
      expect(glowOf('shell', tier).good).toBeGreaterThan(glowOf('reed', tier).good * 1.25);
      expect(glowOf('pearl', tier).perfect).toBe(glowOf('shell', tier).perfect);
      if (tier > 1) expect(glowOf('reed', tier).perfect).toBeLessThan(glowOf('reed', (tier - 1) as Tier).perfect);
    }
    allRings(({ rings }) => { for (const { perfect, good } of rings) expect(Number.isInteger(perfect) && Number.isInteger(good) && perfect >= 50 && good > perfect * 2).toBe(true); });
  });
  it('are played perfectly by whoever meets every real one', () => {
    allRings((view, { charm }) => {
      expect(qualityOf(judgeTouches(view, flawless(view)), charm)).toBe(1);
    });
  });
  it('are none at all for a Moon Charm', () => {
    for (const nature of NATURE_IDS) for (const tier of TIERS) expect(drawApproach(seeded(1), 'moon', tier, nature)).toEqual({ charm: 'moon', rings: [], length: 0, breath: null });
  });
  it('are long ones only for the rare, never the first of a verse, and never false', () => {
    allRings(({ rings }, { tier, place }) => {
      const long = rings.filter(({ hold }) => hold !== null);
      expect(long, `${place} ${tier}`).toHaveLength(longAt(place, tier));
      expect(rings[0]!.hold).toBeNull();
      for (const { hold, decoy, good } of long) {
        expect(decoy).toBe(false);
        // Long enough to feel, and longer than the glow around its beginning
        expect(hold).toBeGreaterThan(good * 1.5);
        expect(hold).toBeLessThan(1500);
      }
    });
    for (const tier of TIERS) expect(HOLDS[tier]).toHaveLength(VERSES[tier].length);
  });
  it('come in two verses for the rare, with a breath nobody has to touch in', () => {
    allRings(({ rings, breath }, { tier, nature }) => {
      expect(breath !== null, nature).toBe(VERSES[tier].length > 1);
      if (!breath) return;
      expect(breath.until - breath.from).toBeGreaterThanOrEqual(1500);
      for (const { opens, meets, good, hold } of rings) expect(meets + (hold ?? 0) + good <= breath.from || opens >= breath.until).toBe(true);
      expect(rings.filter(({ decoy, meets }) => !decoy && meets < breath.from)).toHaveLength(VERSES[tier][0]!);
    });
  });
  it('from before the long rings are still understood', () => {
    const { breath: _breath, rings, ...rest } = drawApproach(seeded(3), 'reed', 6, 'shy');
    const old = { ...rest, rings: rings.map(({ hold: _hold, ...ring }) => ring) } as unknown as ApproachView;
    const { breath, rings: now } = completed(old)!;
    expect(breath).toBeNull();
    expect(now.every(({ hold }) => hold === null)).toBe(true);
    expect(qualityOf(judgeTouches({ rings: now }, now.map(({ meets }) => meets)), 'reed')).toBe(1);
    expect(completed(null)).toBeNull();
  });
  it('follow the hollow: slow with one more long one at the Stair, quick at the Orrery', () => {
    const at = (place: PlaceId, tier: Tier) => drawApproach(seeded(1), 'reed', tier, 'curious', { place, kinGlow: 1 });
    const travel = ({ rings: [first] }: ApproachView) => first!.meets - first!.opens;
    for (const tier of TIERS) {
      expect(travel(at('stair', tier))).toBeGreaterThan(travel(at('glade', tier)));
      expect(travel(at('orrery', tier))).toBeLessThan(travel(at('glade', tier)));
      expect(at('orrery', tier).rings[0]!.good).toBeGreaterThanOrEqual(at('glade', tier).rings[0]!.good);
      expect([longAt('stair', tier) - longAt('glade', tier), longAt('orrery', tier) - longAt('glade', tier)]).toEqual([tier >= 3 ? 1 : 0, 0]);
    }
  });
  it('glow wider for a family that is known, and never so wide that two rings touch', () => {
    expect(glowOfKin(null, 0)).toBe(1);
    expect(([0, 1, 5] as AffinityRank[]).map((rank) => Math.round(100 * glowOfKin(rank, 0)))).toEqual([100, 104, 120]);
    expect(([1, 5] as MasteryRank[]).map((rank) => Math.round(100 * glowOfKin(5, rank)))).toEqual([130, 130]);
    const goodOf = (kinGlow: number) => drawApproach(seeded(1), 'reed', 4, 'sleepy', { place: 'glade', kinGlow }).rings[0]!.good;
    expect(goodOf(1.3)).toBeGreaterThan(goodOf(1.1));
    expect(goodOf(1.1)).toBeGreaterThan(goodOf(1));
    // The widest that could ever be asked for
    for (const place of PLACE_IDS) for (const nature of NATURE_IDS) {
      const { rings } = drawApproach(seeded(5), 'pearl', 1, nature, { place, kinGlow: 5 });
      for (const [i, { meets, good }] of rings.entries()) if (i) expect(meets - good).toBeGreaterThan(rings[i - 1]!.meets + (rings[i - 1]!.hold ?? 0) + rings[i - 1]!.good);
    }
  });
  it('are the same for the same dice', () => {
    for (const nature of NATURE_IDS) expect(drawApproach(seeded(9), 'reed', 6, nature)).toEqual(drawApproach(seeded(9), 'reed', 6, nature));
  });
});

describe('the touches', () => {
  // Anything a hand, or a script, may send
  const clumsy = (random: () => number, { length }: ApproachView) => Array.from({ length: Math.floor(random() * 12) }, () => Math.round(random() * length));
  it('get one verdict for each ring, decoys startled or left alone', () => {
    allRings((view, _about, random) => {
      const verdicts = judgeTouches(view, clumsy(random, view));
      expect(verdicts).toHaveLength(view.rings.length);
      for (const [i, { decoy }] of view.rings.entries()) expect(decoy ? ['startled', 'ignored'] : ['perfect', 'good', 'missed']).toContain(verdicts[i]);
    });
  });
  it.each([20, 60, 120])('gain nothing from hammering every %i ms', (step) => {
    allRings((view, { charm }) => {
      const verdicts = judgeTouches(view, Array.from({ length: Math.ceil(view.length / step) }, (_, i) => i * step));
      expect(verdicts.filter((verdict) => verdict === 'perfect' || verdict === 'good')).toEqual([]);
      expect(qualityOf(verdicts, charm)).toBeLessThanOrEqual(BAIT[charm].forgives ? 0.5 : 0);
    });
  });
  it('gain less from slow tapping without looking than a steady hand would', () => {
    const qualities: number[] = [];
    allRings((view, { charm }) => {
      if (charm !== 'pearl') qualities.push(qualityOf(judgeTouches(view, Array.from({ length: Math.ceil(view.length / 250) }, (_, i) => i * 250)), charm));
    });
    expect(average(qualities)).toBeLessThan(0.1);
  });
  it.each(WITH_RINGS)('with a %s never take the chance out of the range that was shown', (charm) => {
    allRings((view, { tier, nature }, random) => {
      const meet = { tier, trust: 0, kinds: 10, company: false, kin: null };
      const { least, best } = chancesFor(meet)[charm];
      const chance = offerChance(meet, charm, qualityOf(judgeTouches(view, clumsy(random, view)), charm));
      expect(chance, `${nature}, tier ${tier}`).toBeGreaterThanOrEqual(least);
      expect(chance).toBeLessThanOrEqual(best);
    });
  });
  it('gain nothing from a hand that is simply held down', () => {
    allRings((view, { charm }) => {
      const good = judgeTouches(view, [[0, view.length]]).filter((verdict) => verdict === 'perfect' || verdict === 'good');
      expect(good, charm).toEqual([]);
    });
  });
  it('are forgiving at the end of a long ring: only a bad beginning is missed', () => {
    allRings((view, _about, random) => {
      const verdicts = judgeTouches(view, view.rings.filter(({ decoy }) => !decoy).map(({ meets, hold, good }) => (hold === null ? meets : [meets, meets + Math.round(random() * (hold + good))])));
      expect(verdicts).not.toContain('missed');
    });
  });
  it('cost a quarter for each decoy, and never go below nothing', () => {
    expect(qualityOf(['perfect', 'startled', 'perfect'], 'reed')).toBe(1 - STARTLED);
    expect(qualityOf(['good', 'startled', 'startled', 'missed'], 'reed')).toBe(0);
    expect(qualityOf(['perfect', 'ignored', 'good'], 'reed')).toBe(0.75);
  });
  it('of the lead are steady: Good everywhere, and no decoy fools it', () => {
    allRings((view, { charm }) => {
      const verdicts = steadyTouches(view);
      expect(verdicts).toEqual(view.rings.map(({ decoy }) => (decoy ? 'ignored' : 'good')));
      expect(qualityOf(verdicts, charm)).toBe(0.5);
    });
  });
});
