import type { CSSProperties } from 'react'
import type { Tier } from '@hollowtide/contracts'

// The shape of a tier, for those who do not see its colour
export const Crest = ({ tier }: { tier: Tier }) => <i className="crest" style={{ '--tier': tier } as CSSProperties} aria-hidden />
