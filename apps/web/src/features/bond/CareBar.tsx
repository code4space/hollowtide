import type { CareAct, Tastes, WishView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { careIcon, uiIcon } from '../../lib/art'
import { CARE_NAMES } from '../../lib/game'
import { Icon } from '../../ui/Icon'
import './care.css'

// "open" may be used up on another device
type State = 'wish' | 'done' | 'loves' | 'dislikes' | 'favoured' | 'open'
const STATE_TEXTS: Record<State, string> = {
  wish: 'It wishes for this', done: 'Enough today', loves: 'Loves this', dislikes: 'Not keen on it', favoured: 'The tide favours it', open: 'Once a day',
}

interface Props {
  acts: readonly CareAct[]
  onAct: (act: CareAct) => void
  // The act on its way
  doing?: CareAct | null
  done?: readonly CareAct[]
  wishes?: readonly WishView[]
  tastes?: Pick<Tastes, 'loves' | 'dislikes'>
  // From the tide of the day
  favours?: readonly CareAct[]
}

export function CareBar({ acts, onAct, doing = null, done = [], wishes = [], tastes, favours = [] }: Props) {
  function stateOf(act: CareAct): State {
    const wish = wishes.find((one) => one.act === act)
    if (wish?.granted || done.includes(act)) return 'done'
    if (tastes?.dislikes === act) return 'dislikes'
    if (wish) return 'wish'
    if (tastes?.loves === act) return 'loves'
    return favours.includes(act) ? 'favoured' : 'open'
  }

  return (
    <ul className="bond-acts" aria-label="Time together" data-few={acts.length <= 5} data-busy={doing !== null}>
      {acts.map((act) => {
        const state = stateOf(act)
        return (
          <li key={act}>
            <button
              type="button"
              className="slot bond-act"
              data-state={state}
              data-doing={act === doing}
              aria-disabled={doing !== null}
              onClick={() => {
                audio.play('click')
                onAct(act)
              }}
              data-testid={`care-${act}`}
            >
              <Icon src={careIcon(act)} size={48} />
              <b>{CARE_NAMES[act]}</b>
              <small>{STATE_TEXTS[state]}</small>
              {(state === 'wish' || state === 'loves') && <Icon src={uiIcon('heart')} className="bond-act-mark" />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
