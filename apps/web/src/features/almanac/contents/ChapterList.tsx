import type { AlmanacEntry } from '@hollowtide/contracts'
import { Link } from 'react-router-dom'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { CHAPTERS, chapterIcon, countsOf, isBeast, linkTo } from '../chapters'

export function ChapterList({ entries }: { entries: readonly AlmanacEntry[] }) {
  return (
    <nav className="contents" aria-labelledby="contents-heading">
      <header className="contents-head">
        <h3 id="contents-heading" className="type-title">Chapters</h3>
        <Link className="btn btn-white" to={linkTo('index')} data-testid="almanac-look-up">
          <Icon src={uiIcon('magnifier')} /> Look one up
        </Link>
      </header>
      <ol className="contents-list">
        {CHAPTERS.map(({ id, name, place }) => {
          const { met, befriended, total, complete } = countsOf(entries, id)
          return (
            <li key={id}>
              <Link className="contents-row" to={linkTo(id)} data-element={id} data-empty={met === 0}>
                <span className="contents-mark"><Icon src={chapterIcon(id)} /></span>
                <span className="contents-name">{name}</span>
                <span className="contents-place">{place}</span>
                <span className="contents-dots" aria-hidden />
                {complete
                  ? <img className="contents-seal" src={`/book/seal/${id}.png`} alt="Complete" />
                  : <span className="contents-tally">{isBeast(id) ? `${met} of ${total} met` : `${befriended} of ${total}`}</span>}
              </Link>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
