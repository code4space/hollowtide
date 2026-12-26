import type { CreatureView, PassiveView } from '@hollowtide/contracts'
import { natureIcon, roleIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { TypeList } from '../../../ui/TypeBadge'
import { effectOf } from '../creature/temperament'
import { Explained } from './Explained'
import './dossier.css'

const Gift = ({ kicker, icon, name, text }: { kicker: string; icon: string; name: string; text: string }) => (
  <li>
    <Icon src={icon} />
    <div>
      <p className="roost-gift-kicker">{kicker}</p>
      <h3>{name}</h3>
      <p><Explained text={text} /></p>
    </div>
  </li>
)
const sentence = ({ description }: PassiveView) => `${description}.`

// What works all the time, without being chosen
export function Gifts({ creature: { species, trait, passive, temperament, bond }, all = false }: { creature: CreatureView; all?: boolean }) {
  return (
    <ul className="roost-gifts">
      <Gift kicker="Trait" icon={uiIcon('paw')} name={trait.name} text={sentence(trait)} />
      <Gift kicker={`${species.role} gift`} icon={roleIcon(species.role)} name={passive.name} text={sentence(passive)} />
      {all && <Gift kicker="Temperament and nature" icon={natureIcon(bond.nature)} name={`${temperament.name}, ${bond.nature}`} text={`${effectOf(temperament)}.`} />}
    </ul>
  )
}

export const Matchups = ({ species }: Pick<CreatureView, 'species'>) => (
  <div className="roost-matchups">
    <TypeList elements={species.weakTo} label="Fears" />
    <TypeList elements={species.resists} label="Shrugs off" />
  </div>
)
