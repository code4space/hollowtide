import type { FamiliarLine } from '@hollowtide/contracts/admin'
import { counted } from '../../../../lib/counted'
import { CreatureImage } from '../../../../ui/CreatureImage'
import { TypeBadge } from '../../../../ui/TypeBadge'

type Known = Pick<FamiliarLine, 'name' | 'sprite' | 'tier' | 'elements'>
interface Props { familiar: Known & Partial<Pick<FamiliarLine, 'level' | 'star' | 'power' | 'bond' | 'role'>>; detailed?: boolean; note?: string }

export const Creature = ({ familiar, detailed = false, note }: Props) => (
  <span className="adm-creature" data-tier={familiar.tier}>
    <span className="adm-face"><CreatureImage sprite={familiar.sprite} name={familiar.name} element={familiar.elements[0]!} alt="" /></span>
    <span>
      <strong>{familiar.name}</strong>
      <small>{note ?? `Tier ${familiar.tier}${familiar.role ? `, ${familiar.role}` : ''}`}</small>
      {detailed && <small>Level {familiar.level}, {counted(familiar.star ?? 1, 'star')}, power {familiar.power?.toLocaleString('en')}</small>}
      {detailed && <span className="adm-types">{familiar.elements.map((element) => <TypeBadge key={element} element={element} />)}</span>}
    </span>
  </span>
)
