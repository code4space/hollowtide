import type { CareAct, WishView } from '@hollowtide/contracts'
import { careIcon, uiIcon } from '../../lib/art'
import { CARE_NAMES } from '../../lib/game'
import { audio } from '../../audio/AudioManager'
import { Icon } from '../../ui/Icon'
import './wishes.css'

interface Props {
  wishes: readonly WishView[]
  // Makes every open wish a button
  onAct?: (act: CareAct) => void
  busy?: boolean
}

const Wish = ({ act, hint, granted }: WishView) => (
  <>
    <Icon src={careIcon(act)} />
    <span>{hint}</span>
    {granted ? <b className="bond-wish-done"><Icon src={uiIcon('check')} /> Granted</b> : <b>{CARE_NAMES[act]}</b>}
  </>
)

export const WishList = ({ wishes, onAct, busy = false }: Props) => (
  <ul className="bond-wishes" data-testid="wish-list">
    {wishes.map((wish) => (
      <li key={wish.act} data-granted={wish.granted}>
        {onAct && !wish.granted
          ? (
              <button
                type="button"
                className="bond-wish"
                aria-disabled={busy}
                onClick={() => {
                  audio.play('click')
                  onAct(wish.act)
                }}
                data-testid={`wish-${wish.act}`}
              >
                <Wish {...wish} />
              </button>
            )
          : <div className="bond-wish"><Wish {...wish} /></div>}
      </li>
    ))}
  </ul>
)
