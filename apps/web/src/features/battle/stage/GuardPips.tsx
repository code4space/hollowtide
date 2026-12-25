import type { UnitView } from '@hollowtide/contracts'

export function GuardPips({ unit, breaks }: { unit: UnitView; breaks: boolean }) {
  const { guard, maxGuard, broken } = unit
  return (
    <span className="guard" data-breaks={breaks} data-many={maxGuard > 5} role="img" aria-label={broken ? 'Guard broken' : `Guard ${guard} of ${maxGuard}`}>
      {Array.from({ length: maxGuard }, (_, index) => (
        <i key={index} className="pip" data-state={broken ? 'cracked' : index < guard ? 'whole' : 'spent'} />
      ))}
    </span>
  )
}
