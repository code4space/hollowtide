import type { CSSProperties } from 'react'
import './starRow.css'

export const StarRow = ({ star, max }: { star: number; max: number }) => (
  <span className="roost-star-row" role="img" aria-label={`${star} of ${max} stars`} style={{ '--of': max, '--stars': star } as CSSProperties}>
    <i key={star} />
  </span>
)
