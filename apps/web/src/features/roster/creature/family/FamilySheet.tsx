import type { CreatureView } from '@hollowtide/contracts'
import { Modal } from '../../../../ui/Modal'
import { QueryState, Skeleton } from '../../../../ui/states'
import { FamilyLadder } from './FamilyLadder'
import { useFamily } from './useFamily'

export function FamilySheet({ creature, onClose }: { creature: CreatureView; onClose: () => void }) {
  const { family, query } = useFamily(creature)
  return (
    <Modal title={family ? `The ${family.name} family` : 'Its family'} onClose={onClose} testId="family-sheet">
      <QueryState query={query} skeleton={<Skeleton height={64} count={5} />}>
        {() => (family ? <FamilyLadder family={family} /> : <p>Nobody has written about this family yet.</p>)}
      </QueryState>
    </Modal>
  )
}
