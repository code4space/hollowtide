import { useEffect } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { useOwnSounds } from '../../../../audio/OwnSounds'
import { noteUp } from '../../../../audio/tuning'
import { Modal } from '../../../../ui/Modal'
import { QueryState, Skeleton } from '../../../../ui/states'
import { FamilyLadder } from './FamilyLadder'
import { useFamily } from './useFamily'

// Looked at, not earned just now
const SOFTLY = 0.5
// Each crest has a note of its own
function useCrest(rank: number) {
  const sounds = useOwnSounds()
  useEffect(() => {
    if (rank > 0) sounds.play('familyRank', { pitch: noteUp(rank - 1), level: SOFTLY })
  }, [sounds, rank])
}

export function FamilySheet({ creature, onClose }: { creature: CreatureView; onClose: () => void }) {
  const { family, root, query } = useFamily(creature)
  useCrest(family?.rank ?? 0)
  return (
    <Modal title={root ? `The ${root} family` : 'Its family'} onClose={onClose} testId="family-sheet">
      <QueryState query={query} skeleton={<Skeleton height={64} count={5} />}>
        {() => (family ? <FamilyLadder family={family} /> : <p>Nobody has written about this family yet.</p>)}
      </QueryState>
    </Modal>
  )
}
