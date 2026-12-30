import type { Catalogue, FamiliarShape } from '@hollowtide/contracts/admin'
import { Stepper } from '../../parts/Controls'

const RANKS = [['role', 'Role ability'], ['element', 'Element ability'], ['signature', 'Signature ability']] as const

export function ShapeFields({ shape, limits, bonds, onChange }: { shape: FamiliarShape; limits: Catalogue['limits']; bonds: Catalogue['bonds']; onChange: (shape: FamiliarShape) => void }) {
  const cap = shape.star * limits.levelsPerStar
  const bond = bonds.findLast(({ at }) => shape.affinity >= at)?.name
  return (
    <div className="adm-shape">
      <Stepper label="Stars" value={shape.star} min={1} max={limits.star} onChange={(star) => onChange({ ...shape, star, level: Math.min(shape.level, star * limits.levelsPerStar) })} testId="shape-star" />
      <Stepper label={`Level (up to ${cap})`} value={shape.level} min={1} max={cap} onChange={(level) => onChange({ ...shape, level })} testId="shape-level" />
      <Stepper label={`Bond (${bond ?? 'none'})`} value={shape.affinity} min={0} max={limits.affinity} step={10} onChange={(affinity) => onChange({ ...shape, affinity })} testId="shape-affinity" />
      {RANKS.map(([id, label]) => <Stepper key={id} label={label} value={shape.ranks[id]} min={1} max={limits.rank} onChange={(rank) => onChange({ ...shape, ranks: { ...shape.ranks, [id]: rank } })} testId={`shape-${id}`} />)}
    </div>
  )
}
