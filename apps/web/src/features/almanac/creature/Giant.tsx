import { calmLook } from '../../battle/boss/calm'
import { showNamed } from '../../battle/boss/registry'
import { SleeperFigure } from '../../battle/boss/SleeperFigure'

// Larger than its picture. Stands where the Diorama lets others stand
export default function Giant({ sprite, asleep }: { sprite: string; asleep: boolean }) {
  const show = showNamed(sprite)
  return show && <div className="page-plate-giant" data-testid="almanac-giant" data-asleep={asleep}><SleeperFigure show={show} look={calmLook(show, asleep ? { phase: 3, asleep } : {})} pixel="var(--art)" /></div>
}
