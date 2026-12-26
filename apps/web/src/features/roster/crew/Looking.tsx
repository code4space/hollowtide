import { useEffect, type Ref } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { useVoices } from '../../../audio/useVoices'
import { useCrew } from './crewContext'
import { Dossier } from './Dossier'
import { DossierSheet } from './DossierSheet'
import { useGaze, type Gazing } from './gaze'
import type { Member } from '../team/useTeam'

// Nobody looked at yet: the first of the team, or of the shelves
export function lookedAt({ seen }: Pick<Gazing, 'seen'>, members: readonly Member[], page: readonly CreatureView[]): CreatureView | undefined {
  const known = [...page, ...members.flatMap(({ data }) => data ?? [])]
  if (!seen) return members[0]?.data ?? page[0]
  // What was seen may have changed since
  return known.find(({ id }) => id === seen.id) ?? seen
}

interface Props { page: readonly CreatureView[]; onCompare: () => void; ref: Ref<HTMLElement> }

// The only part that follows the pointer
export function Looking({ page, onCompare, ref }: Props) {
  const { gaze, members, fit, lineup: { roster } } = useCrew()
  const gazing = useGaze(gaze)
  const creature = lookedAt(gazing, members, page)
  const reading = fit === 'narrow' && gazing.open
  // Ready to speak when it joins
  useVoices(creature ? [{ form: creature.species.sprite, own: creature.bond.look.voice }] : [])
  useEffect(() => {
    if (reading) roster.current?.querySelector('[data-seen="true"]')?.scrollIntoView?.({ block: 'nearest' })
  }, [reading, creature?.id, roster])

  if (!creature) return null
  if (fit !== 'narrow') return <Dossier ref={ref} creature={creature} onCompare={onCompare} />
  if (!reading) return null
  const at = page.findIndex(({ id }) => id === creature.id)
  return <DossierSheet creature={creature} before={page[at - 1] ?? null} after={page[at + 1] ?? null} onTurn={gaze.open} onCompare={onCompare} onClose={gaze.close} />
}
