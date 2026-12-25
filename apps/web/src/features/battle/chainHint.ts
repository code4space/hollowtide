import type { UnitView } from '@hollowtide/contracts'

const MOST_LINKS = 3
const EACH = 12
const CRACKS_FROM = 2

// Words only, the forecast already counts it
export function chainHint({ side, effects }: UnitView) {
  const links = side === 1 ? Math.min(MOST_LINKS, effects.chain) : 0
  return links ? { links, more: `+${links * EACH}%`, cracks: links >= CRACKS_FROM } : null
}
