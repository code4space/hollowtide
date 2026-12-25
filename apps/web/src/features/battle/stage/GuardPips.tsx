import type { UnitView } from '@hollowtide/contracts'

export function GuardPips({ unit, breaks }: { unit: UnitView; breaks: boolean }) {
  const { guard, maxGuard, broken, hp, side } = unit
  const isWorn = side === 1 && hp > 0 && !broken && guard < maxGuard
  return (
    <span className="guard" data-guide={isWorn ? 'guard' : undefined} data-breaks={breaks} data-many={maxGuard > 5} role="img" aria-label={broken ? 'Guard broken' : `Guard ${guard} of ${maxGuard}`}>
      {Array.from({ length: maxGuard }, (_, index) => (
        <i key={index} className="pip" data-state={broken ? 'cracked' : index < guard ? 'whole' : 'spent'} />
      ))}
    </span>
  )
}
