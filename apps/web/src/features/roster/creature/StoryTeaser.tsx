import { Link } from 'react-router-dom'
import type { SpeciesView } from '@hollowtide/contracts'
import { useGetAlmanacPageQuery } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { emblemOf } from '../../../lib/art'

const firstLine = (text: string) => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text

export function StoryTeaser({ species }: { species: SpeciesView }) {
  const page = useGetAlmanacPageQuery(species.id).data
  const line = page && (page.nature ?? page.origin ?? page.habitat)
  return (
    <Link className="roost-story-teaser" to={`/almanac/${species.id}`} onClick={() => audio.play('page')} data-testid="open-almanac">
      <img src={emblemOf('almanac', true)} alt="" />
      <span>
        <strong>{page?.entry.epithet ?? 'Its page in the Almanac'}</strong>
        <span>{line ? firstLine(line) : 'There is more to write down about it.'}</span>
        <em>Read its page</em>
      </span>
    </Link>
  )
}
