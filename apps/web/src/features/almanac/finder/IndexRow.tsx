import { Link } from 'react-router-dom'
import type { AlmanacEntry } from '@hollowtide/contracts'
import { iconOf } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { chapterIcon, chapterOf, isInColour } from '../chapters'
import { Paws } from '../chapter/Paws'

export function IndexRow({ entry, from }: { entry: AlmanacEntry; from: string }) {
  const { id, species, chapter, epithet, rumour, familiarity } = entry
  return (
    <li>
      <Link className="index-row" to={`/almanac/${id}`} state={{ from }} viewTransition data-testid="almanac-entry" data-state={entry.state}>
        {species
          ? <img className="index-face" data-sketch={!isInColour(entry)} src={iconOf(species.sprite)} alt="" loading="lazy" />
          : <span className="index-face index-unknown" aria-hidden />}
        <span className="index-words">
          <span className="index-name">{species?.name ?? 'Not met yet'}{species && <Paws level={familiarity} />}</span>
          <span className="index-line">{epithet ?? rumour}</span>
        </span>
        <Icon src={chapterIcon(chapter)} label={chapterOf(chapter).name} />
      </Link>
    </li>
  )
}
