import type { NatureId, Tier } from '@hollowtide/contracts';
import { attemptsFor, MANNERS, TIERS } from '../src/content/capture.js';
import { drawApproach, judgeTouches, qualityOf } from '../src/modules/gacha/approach.js';
import { offerChance } from '../src/modules/gacha/odds.js';
import { HANDS, touchesOf, type Hands } from './touches.js';

// npm run sim:catching -- [approaches for each tier]
const RUNS = Number(process.argv[2] ?? 20_000);
const NATURES = Object.keys(MANNERS) as NatureId[];
// A player in the middle of the game, with everyday bait
const KINDS = 10;

// Mean quality, chance of the first try, and of all tries together
function play(tier: Tier, hands: Hands) {
  const total = { quality: 0, first: 0, end: 0, seconds: 0 };
  for (let run = 0; run < RUNS; run++) {
    let gone = 1;
    for (let trust = 0; trust < attemptsFor(tier); trust++) {
      const approach = drawApproach(Math.random, 'reed', tier, NATURES[run % NATURES.length]!);
      const quality = qualityOf(judgeTouches(approach, touchesOf(approach, hands)), 'reed');
      const chance = offerChance({ tier, trust, kinds: KINDS, company: false, kin: null }, 'reed', quality);
      gone *= 1 - chance / 100;
      if (!trust) { total.quality += quality; total.first += chance; total.seconds += approach.length / 1000; }
    }
    total.end += 100 * (1 - gone);
  }
  return Object.fromEntries(Object.entries(total).map(([key, sum]) => [key, sum / RUNS])) as typeof total;
}

console.log(`${RUNS} approaches each, ${KINDS} kinds, Reed. Quality, first try, in the end`);
for (const [name, hands] of Object.entries(HANDS)) {
  const cells = TIERS.map((tier) => { const { quality, first, end } = play(tier, hands); return `T${tier} ${(quality * 100).toFixed(0)} ${first.toFixed(1)}% ${end.toFixed(1)}%`; });
  console.log(name.padEnd(10), cells.join('   '));
}
console.log('seconds'.padEnd(10), TIERS.map((tier) => `T${tier} ${play(tier, HANDS.flawless!).seconds.toFixed(1)}`).join('   '));
