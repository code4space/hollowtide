import { useState } from 'react'
import type { EncounterView, Tier } from '@hollowtide/contracts'
import { resourceIcon } from '../../lib/art'
import { useShortcuts } from '../../input'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'

interface Props {
  draws: number
  guest: EncounterView | null
  rareTier: Tier
  searching: boolean
  disabled: boolean
  onSearch: () => void
}

export function SearchButton({ draws, guest, rareTier, searching, disabled, onSearch }: Props) {
  // A rare guest is not sent away by one hasty tap
  const [sure, setSure] = useState<string | null>(null)
  const asks = guest !== null && guest.species.tier >= rareTier && sure === guest.id
  const guarded = guest !== null && guest.species.tier >= rareTier && !asks

  function press() {
    if (guarded) return setSure(guest.id)
    setSure(null)
    onSearch()
  }

  useShortcuts({ s: { label: 'Search', run: press } }, { active: !disabled && draws > 0 })

  const text = searching ? 'Searching...' : asks ? `Let ${guest.species.name} go?` : guest ? 'Search again' : 'Search'
  return (
    <div className="search">
      <Button
        weight={guest ? 'normal' : 'primary'}
        tone="orange"
        size="big"
        hint="s"
        disabled={disabled || draws < 1}
        onClick={press}
        onBlur={() => setSure(null)}
        data-focus-first={!guest || undefined}
        data-guide={!guest && !disabled && draws > 0 ? 'draw' : undefined}
        data-testid="draw-next"
      >
        {text}
      </Button>
      <p className="search-cost" data-testid="draw-count">
        <Icon src={resourceIcon('draw')} />
        <span>
          {draws} <span className="search-unit">{draws === 1 ? 'draw' : 'draws'} left</span>
        </span>
      </p>
    </div>
  )
}
