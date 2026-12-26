import type { CreatureView, Element, TalentId } from '@hollowtide/contracts'
import { elementIcon, iconOf } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { TALENTS } from '../talents'
import './beside.css'

const minus = <T,>(all: readonly T[], others: readonly T[]) => all.filter((one) => !others.includes(one))

const Only = ({ creature, talents, fears }: { creature: CreatureView; talents: TalentId[]; fears: Element[] }) => (
  <div>
    <h4><img src={iconOf(creature.species.sprite)} alt="" draggable={false} />Only {creature.species.name}</h4>
    <ul>
      {talents.map((id) => <li key={id}><Icon src={TALENTS[id].icon} size={16} />{TALENTS[id].name}</li>)}
      {fears.map((element) => <li key={element} data-bad="true"><Icon src={elementIcon(element)} size={16} />Fears {element}</li>)}
      {talents.length + fears.length === 0 && <li>Nothing the other lacks</li>}
    </ul>
  </div>
)

interface Props { creature: CreatureView; pinned: CreatureView; onOpen: () => void; onUnpin: () => void }

// Where two differ. What they share is left out
export function Beside({ creature, pinned, onOpen, onUnpin }: Props) {
  const only = (one: CreatureView, other: CreatureView) => <Only creature={one} talents={minus(one.talents, other.talents)} fears={minus(one.species.weakTo, other.species.weakTo)} />
  return (
    <section className="roost-beside" aria-label={`Beside ${pinned.species.name}`} data-testid="beside">
      <div className="roost-beside-two">{only(creature, pinned)}{only(pinned, creature)}</div>
      <div className="roost-beside-acts">
        <Button size="small" onClick={onOpen} data-testid="beside-open">Side by side</Button>
        <Button size="small" weight="quiet" onClick={onUnpin} data-testid="beside-unpin">Let go of {pinned.species.name}</Button>
      </div>
    </section>
  )
}
