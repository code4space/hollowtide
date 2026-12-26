import type { CSSProperties } from 'react'
import type { Tier } from '@hollowtide/contracts'
import { starOf } from './starMetal'

const TIERS = 8

// One cut star for every tier, each tier of another stone
export const TierStars = ({ tier }: { tier: Tier }) => (
  <span className="tier-stars" role="img" aria-label={`Tier ${tier} of ${TIERS}`} style={{ '--stone': `url("${starOf(tier)}")`, '--light': `url("${starOf('light')}")` } as CSSProperties}>
    {Array.from({ length: tier }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}
  </span>
)

// How far your own one has come
export const CrewStars = ({ star, most }: { star: number; most: number }) => (
  <span className="crew-stars" role="img" aria-label={`${star} of ${most} stars`}>
    {Array.from({ length: most }, (_, i) => <i key={i} data-on={i < star || undefined} data-new={i === star - 1 || undefined} />)}
  </span>
)
