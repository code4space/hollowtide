import type { Tier } from '@hollowtide/contracts'
import { Crest } from '../Crest'
import { RARITY } from '../words'

export const TierMark = ({ tier }: { tier: Tier }) => (
  <span className="who-tier" data-tier={tier} title={RARITY[tier]}><Crest tier={tier} /><span className="sr-only">Tier </span>{tier}</span>
)
