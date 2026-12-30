import type { AlmanacPage } from '@hollowtide/contracts'
import { bondIcon, rankIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'

// Affinity opens this one, knowledge does not
export function LastPage({ hint, text }: NonNullable<AlmanacPage['bondPage']>) {
  return (
    <section className="passage last-page" data-open={text !== null} data-testid="almanac-last-page">
      <h3>The last page</h3>
      <div>
        <Icon src={text ? rankIcon(5) : bondIcon('lore')} size={48} />
        {text
          ? <p className="last-page-text">{text}</p>
          : (
              <p>
                <em>{hint}</em>
                <span>No amount of study opens this page. It only opens for somebody who is <strong>Soulbound</strong> to one.</span>
              </p>
            )}
      </div>
    </section>
  )
}
