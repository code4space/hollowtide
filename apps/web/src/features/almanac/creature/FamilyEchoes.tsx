import type { MasteryView } from '@hollowtide/contracts'
import { FamilyLadder } from '../../roster/creature/family/FamilyLadder'

export const FamilyEchoes = ({ mastery }: { mastery: MasteryView }) => (
  <section className="passage" data-testid="almanac-mastery">
    <h3>How well you know the family</h3>
    <FamilyLadder family={mastery} />
  </section>
)
