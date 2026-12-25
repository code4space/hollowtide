import { useState } from 'react'
import { useAlmanacEntries } from './useAlmanacEntries'

// What the harbour says about somebody nobody here has met
export function RumourSlip() {
  const entries = useAlmanacEntries()
  const [luck] = useState(Math.random)
  const strangers = (entries ?? []).filter(({ source, state }) => source === 'wild' && state === 'unknown')
  const stranger = strangers[Math.floor(luck * strangers.length)]
  if (!stranger) return null
  return (
    <aside className="rumour-slip" aria-label="A rumour from the harbour" data-testid="rumour-slip">
      <p>{stranger.rumour}</p>
      <p className="rumour-count"><strong>{strangers.length}</strong> {strangers.length === 1 ? 'kind' : 'kinds'} you have never met</p>
    </aside>
  )
}
