import type { CSSProperties } from 'react'
import type { Tier } from '@hollowtide/contracts'
import { RARITY_NAMES } from './rarity'
import './rarity.css'

// A shape and a word, so colour is never needed
export const RarityMark = ({ tier }: { tier: Tier }) => (
  <span className="roost-rarity" style={{ '--gem': tier - 1 } as CSSProperties}>
    <i aria-hidden />
    {RARITY_NAMES[tier]}
  </span>
)
