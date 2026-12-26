import { useEffect, type Ref } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { useVoices } from '../../../audio/useVoices'
import { useCrew } from './crewContext'
import { Dossier } from './Dossier'
import { DossierSheet } from './DossierSheet'
import { lookedAt, useGaze } from './gaze'

interface Props {
  page: readonly CreatureView[]
  onCompare: () => void
  // Once the sheet is shut
  onShut: () => void
  ref: Ref<HTMLElement>
}

// The only part that follows the pointer
export function Looking({ page, onCompare, onShut, ref }: Props) {
  const { gaze, members, fit, lineup: { roster } } = useCrew()
  const gazing = useGaze(gaze)
  const creature = lookedAt(gazing, members, page)
  const reading = fit === 'narrow' && gazing.open
  // Ready to speak when it joins
  useVoices(creature ? [{ form: creature.species.sprite, own: creature.bond.look.voice }] : [])
  useEffect(() => {
    if (!reading) return
    // The sheet comes first, scrolling is slow
    const frame = requestAnimationFrame(() => roster.current?.querySelector('[data-seen="true"]')?.scrollIntoView?.({ block: 'nearest' }))
    return () => cancelAnimationFrame(frame)
  }, [reading, creature?.id, roster])

  if (!creature) return null
  if (fit !== 'narrow') return <Dossier ref={ref} creature={creature} onCompare={onCompare} />
  if (!reading) return null
  const at = page.findIndex(({ id }) => id === creature.id)
  function shut() {
    gaze.close()
    onShut()
  }
  return <DossierSheet creature={creature} before={page[at - 1] ?? null} after={page[at + 1] ?? null} onTurn={gaze.open} onCompare={onCompare} onClose={shut} />
}
