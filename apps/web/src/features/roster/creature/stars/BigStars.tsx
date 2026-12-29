import { Sparks } from '../upgrade/Sparks'
import './bigStars.css'

// The stars as large as a moment needs them. The fresh one falls into its place
export const BigStars = ({ star, max, fresh }: { star: number; max: number; fresh: boolean }) => (
  <p className="roost-big-stars" role="img" aria-label={`${star} of ${max} stars`} data-full={star === max}>
    {Array.from({ length: max }, (_, index) => (
      <span key={index} data-on={index < star} data-fresh={(fresh && index === star - 1) || undefined}><i />{fresh && index === star - 1 && <Sparks count={18} />}</span>
    ))}
  </p>
)
