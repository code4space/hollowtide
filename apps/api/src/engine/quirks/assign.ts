import type { QuirkId, Role } from '@hollowtide/contracts';
import { QUIRK_IDS, QUIRKS } from '../../content/quirks.js';
import { pick, roll, type RngHolder } from '../rng.js';
import type { UnitSetup } from '../types.js';

const fits = (id: QuirkId, roles: Role[]) => (!QUIRKS[id].crowd || roles.length > 1) && roles.some((role) => QUIRKS[id].suits.includes(role));
// Some habits need the right one to carry them
export const quirksFor = (level: number, roles: Role[]): QuirkId[] => QUIRK_IDS.filter((id) => QUIRKS[id].from <= level && fits(id, roles));

// Newcomers meet them one at a time
const TWO_FROM = 26;
export const mostQuirks = (level: number) => (level >= TWO_FROM ? 2 : 1);

export function drawQuirks(rng: RngHolder, level: number, roles: Role[], count: number): QuirkId[] {
  const drawn: QuirkId[] = [];
  while (drawn.length < count) {
    const free = quirksFor(level, roles).filter((id) => !drawn.includes(id));
    if (!free.length) break;
    drawn.push(pick(rng, free));
  }
  return drawn;
}

// Each goes to whom it suits best
export function withQuirks(rng: RngHolder, setups: UnitSetup[], ids: QuirkId[] = []): UnitSetup[] {
  const holders = new Map<UnitSetup, QuirkId>();
  for (const id of ids) {
    if (QUIRKS[id].crowd && setups.length < 2) continue;
    const { suits } = QUIRKS[id];
    const rank = ({ role }: UnitSetup) => (suits.includes(role) ? suits.indexOf(role) : suits.length);
    const free = setups.filter((setup) => !holders.has(setup)).map((setup) => ({ setup, at: rank(setup) + roll(rng) * 0.5 }));
    const best = free.reduce<(typeof free)[number] | undefined>((top, each) => (!top || each.at < top.at ? each : top), undefined);
    if (best) holders.set(best.setup, id);
  }
  return setups.map((setup) => (holders.has(setup) ? { ...setup, quirk: holders.get(setup)! } : setup));
}
