import type { Tier } from '@hollowtide/contracts'
import { Crest } from '../Crest'
import { RARITY_NAMES } from '../../roster/rarity'

export const TierMark = ({ tier }: { tier: Tier }) => (
  <span className="who-tier" data-tier={tier} title={RARITY_NAMES[tier]}><Crest tier={tier} /><span className="sr-only">Tier </span>{tier}</span>
)
