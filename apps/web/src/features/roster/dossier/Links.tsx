import type { LinkView } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { listed, shiftIcon } from './shiftArt'
import { Explained } from './Explained'
import './dossier.css'

function Mates({ link: { alone, team, roster, more } }: { link: LinkView }) {
  return (
    <p className="roost-link-mates">
      {team.length > 0 && <span data-near="true"><Icon src={uiIcon('flag')} size={16} label="In your team" />{listed(team)}</span>}
      {alone && <span data-near="true">Does it alone</span>}
      {roster.length > 0 && <span>{team.length > 0 || alone ? 'also ' : 'with '}{more > 0 ? `${roster.join(', ')} and ${more} more` : listed(roster)}</span>}
    </p>
  )
}

// What it sets off with others, whoever stands in the team first
export function Links({ links }: { links: LinkView[] }) {
  if (!links.length) return <p>It works on its own. Nobody of yours adds to it.</p>
  return (
    <ul className="roost-links">
      {links.map((link) => (
        <li key={link.id} data-ready={link.team.length > 0 || link.alone}>
          <Icon src={shiftIcon(link)} size={32} />
          <div>
            <h4>{link.name}</h4>
            <p><Explained text={link.text} /></p>
            <Mates link={link} />
          </div>
        </li>
      ))}
    </ul>
  )
}
