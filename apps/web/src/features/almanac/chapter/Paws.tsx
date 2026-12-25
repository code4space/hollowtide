import type { KnowledgeLevel } from '@hollowtide/contracts'
import { STEPS } from '../chapters'

// One mark for each step of knowing each other
export const Paws = ({ level }: { level: KnowledgeLevel }) => (
  <span className="paws" role="img" aria-label={`Knowledge ${level} of 4${level ? `, ${STEPS[level - 1]}` : ''}`}>
    {STEPS.map((name, i) => <i key={name} data-on={i < level} data-last={level === 4} />)}
  </span>
)
