import { useState } from 'react'
import type { GachaState } from '@hollowtide/contracts'
import { useGetOddsQuery } from '../../api/endpoints'
import { formatChance } from '../../lib/game'
import { chanceOfNew } from './newFaces'
import { useAlmanacEntries } from './useAlmanacEntries'

// What the harbour says about somebody nobody here has met
export function RumourSlip({ pity }: { pity: GachaState['pity'] }) {
  const entries = useAlmanacEntries()
  const { data: odds } = useGetOddsQuery()
  const [luck] = useState(Math.random)
  if (!entries || !odds) return null
  const strangers = entries.filter(({ source, state }) => source === 'wild' && state === 'unknown')
  const stranger = strangers[Math.floor(luck * strangers.length)]
  if (!stranger) return null
  return (
    <aside className="rumour-slip" aria-label="A rumour from the harbour" data-testid="rumour-slip">
      <p>{stranger.rumour}</p>
      <p className="rumour-chance"><strong>{formatChance(chanceOfNew(odds.encounter, entries, pity))}</strong> to meet a new face next</p>
    </aside>
  )
}
