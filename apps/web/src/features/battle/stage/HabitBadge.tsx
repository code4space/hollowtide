import type { UnitView } from '@hollowtide/contracts'
import { quirkIcon } from '../../../lib/art'
import { Tooltip } from '../../../ui/Tooltip'

const GAUGE_STEPS = 3

// Hangs off the plate, so it stays in sight whatever the plate says
export function HabitBadge({ unit: { quirk, hp } }: { unit: UnitView }) {
  if (!quirk || hp <= 0) return null
  const { id, name, text, answer, now, gauge, awake } = quirk
  return (
    <Tooltip tip={<><b>{name}</b><br />{text}.<br />{now && <>Now: {now}.<br /></>}{answer}.</>}>
      <span className="habit-badge" data-awake={awake} data-full={gauge ? gauge.value >= gauge.max : undefined} data-testid="habit-badge">
        <img src={quirkIcon(id)} alt={`${name}. ${now ?? ''}`} width={16} height={16} />
        {gauge && (
          <span className="habit-gauge" aria-hidden>
            {Array.from({ length: GAUGE_STEPS }, (_, step) => <i key={step} data-on={gauge.value * GAUGE_STEPS > step * gauge.max} />)}
          </span>
        )}
      </span>
    </Tooltip>
  )
}
