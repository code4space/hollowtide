import type { JobId } from '../../../content/strategies.js';
import type { WeatherId } from '@hollowtide/contracts';
import { WEATHERS } from '../../../content/weather.js';
import { LINKS } from './links.js';
import { damageIn, type Reading } from './reading.js';
import type { Candidate } from './shape.js';

const WEATHER_IDS = Object.keys(WEATHERS) as WeatherId[];
const best = (values: number[]) => values.reduce((top, value) => Math.max(top, value), 0);
const shieldOf = ({ each }: Reading) => each.shield + each.draw / 2;

// How well somebody does a job, only ever compared within one crew
const MEASURES: Record<JobId, (candidate: Candidate) => number> = {
  front: ({ reading }) => reading.bulk * (0.08 + reading.each.draw + reading.each.shield / 2 + reading.each.armour / 2),
  healer: ({ reading }) => reading.each.heal + reading.each.shield / 3,
  hitter: ({ reading }) => damageIn(reading.each) + damageIn(reading.ultimate.worth) / 8,
  opener: ({ reading, parts: [, , , speed, opening] }) => opening * speed,
  helper: ({ reading: { each } }) => each.spur + each.tempo + each.open,
  grinder: ({ reading: { each } }) => each.lasting + each.armour / 2 + each.strike / 4,
  starter: ({ ties }) => best(ties.map(({ brings }, i) => (LINKS[i]!.kind === 'weather' ? 0 : brings))),
  closer: ({ ties }) => best(ties.map(({ takes }, i) => (LINKS[i]!.kind === 'weather' ? 0 : takes * (LINKS[i]!.kind === 'reaction' ? 0.8 : 1)))),
  caller: ({ reading }) => Number(reading.each.sky > 0),
  lover: ({ reading }) => best(WEATHER_IDS.map((id) => reading.gains()[id] ?? 0)),
  jailer: ({ reading: { each } }) => each.hold * 2 + each.weaken / 2,
  weakener: ({ reading: { each } }) => each.weaken + each.open / 2 + each.hold / 2,
  drummer: ({ reading: { each } }) => each.momentum + each.tempo / 4,
  soloist: ({ ultimate }) => ultimate,
  keeper: ({ reading }) => reading.each.heal + shieldOf(reading),
  breaker: ({ reading: { each } }) => each.strike * (1 + each.crack / 2) + each.crack * 0.05,
};
export const measureOf = (job: JobId, candidate: Candidate) => MEASURES[job](candidate);
