import type { CSSProperties } from 'react'
import type { Tier } from '@hollowtide/contracts'
import { gemOf } from './gemCut'

const TIERS = 8

// One cut gem for every tier, each tier of another stone. Stars are for growth alone
export const TierGems = ({ tier }: { tier: Tier }) => (
  <span className="tier-gems" role="img" aria-label={`Tier ${tier} of ${TIERS}`} style={{ '--stone': `url("${gemOf(tier)}")`, '--light': `url("${gemOf('light')}")` } as CSSProperties}>
    {Array.from({ length: tier }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}
  </span>
)
