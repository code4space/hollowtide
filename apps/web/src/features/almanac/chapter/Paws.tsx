import type { AlmanacEntry } from '@hollowtide/contracts'
import { isBeast, STEPS } from '../chapters'

// One mark for each step of knowing each other
export const Paws = ({ entry: { knowledge: level, chapter } }: { entry: AlmanacEntry }) => (
  <span className="paws" role="img" aria-label={`Knowledge ${level} of 4${level && !isBeast(chapter) ? `, ${STEPS[level - 1]}` : ''}`}>
    {STEPS.map((name, i) => <i key={name} data-on={i < level} data-last={level === 4} />)}
  </span>
)
