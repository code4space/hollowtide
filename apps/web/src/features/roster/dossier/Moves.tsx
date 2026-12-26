import type { CreatureView, FactView } from '@hollowtide/contracts'
import { elementIcon, uiIcon } from '../../../lib/art'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { Explained } from './Explained'
import { aimOf, restOf, SLOTS, TARGETS } from './moveWords'
import './dossier.css'

interface MoveProps { name: string; icon: string; element: string | null; tag: string; meta: string; facts: FactView[]; text: string; locked?: boolean }

const Move = ({ name, icon, element, tag, meta, facts, text, locked = false }: MoveProps) => (
  <li className="roost-move" data-locked={locked} data-slot={tag}>
    <Icon src={locked ? uiIcon('lock') : icon} label={element ?? ''} />
    <div>
      <h4>{name} <small>{tag}</small></h4>
      <p className="roost-move-meta"><Explained text={meta} /></p>
      {facts.length > 0 ? <Facts facts={facts} size="small" as={Explained} /> : <p><Explained text={text} /></p>}
    </div>
  </li>
)

// Everything it can do in a fight, one card each
export const Moves = ({ creature: { skills, ultimate } }: { creature: CreatureView }) => (
  <ul className="roost-moves">
    {skills.map((skill) => (
      <Move
        key={skill.id}
        name={skill.name}
        icon={skill.element ? elementIcon(skill.element) : uiIcon('paw')}
        element={skill.element}
        tag={SLOTS[skill.slot]}
        meta={skill.unlocksAt === null ? `For ${aimOf(skill)}. ${restOf(skill.cooldown)}.` : `Wakes at level ${skill.unlocksAt}. For ${aimOf(skill)}.`}
        facts={skill.facts}
        text={skill.description}
        locked={skill.unlocksAt !== null}
      />
    ))}
    <Move
      name={ultimate.name}
      icon={ultimate.element ? elementIcon(ultimate.element) : uiIcon('seal')}
      element={ultimate.element}
      tag="Ultimate"
      meta={`For ${TARGETS[ultimate.target]}. Waits for a full wave.`}
      facts={ultimate.facts}
      text={ultimate.description}
    />
  </ul>
)
