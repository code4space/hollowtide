import type { Treat } from '@hollowtide/contracts'
import { Link } from 'react-router-dom'
import { useGetPlayerQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { pictureOf, resourceIcon, uiIcon } from '../../lib/art'
import { FOODS, GIFTS, RESOURCE_NAMES } from '../../lib/game'
import { Icon } from '../../ui/Icon'
import { Modal } from '../../ui/Modal'
import './treats.css'

const SHELVES = {
  feed: { treats: FOODS, title: 'What will it be?', empty: 'Your bag has crumbs in it, and that is all.' },
  gift: { treats: GIFTS, title: 'Which present?', empty: 'You have nothing to give but yourself.' },
} as const

interface Props {
  act: keyof typeof SHELVES
  // Null while nobody knows it
  favourite?: Treat | null
  onPick: (treat: Treat) => void
  onClose: () => void
}

const Sources = () => (
  <p className="bond-treat-sources">
    Look around <Link to="/cove">the Cove</Link>, it hides something new every day. Errands in the <Link to="/journal">journal</Link> pay in treats too.
  </p>
)

export function TreatPicker({ act, favourite = null, onPick, onClose }: Props) {
  const { treats, title, empty } = SHELVES[act]
  const balances = useGetPlayerQuery().data?.balances
  const amountOf = (treat: Treat) => balances?.[treat] ?? 0
  const first = treats.find((treat) => treat === favourite && amountOf(treat)) ?? treats.find(amountOf)

  return (
    <Modal title={title} onClose={onClose} testId="treat-picker">
      {!first && (
        <div className="bond-treat-none" data-testid="treats-empty">
          <img src={pictureOf('crate')} alt="" width={160} height={112} />
          <p>{empty}</p>
        </div>
      )}
      {first && (
        <ul className="bond-treats">
          {treats.map((treat) => (
            <li key={treat}>
              <button
                type="button"
                className="slot bond-treat"
                disabled={!amountOf(treat)}
                data-focus-first={treat === first || undefined}
                onClick={() => {
                  audio.play('select')
                  onPick(treat)
                }}
                data-testid={`treat-${treat}`}
              >
                <Icon src={resourceIcon(treat)} size={48} />
                <b>{RESOURCE_NAMES[treat]}</b>
                <small>{amountOf(treat) ? `You have ${amountOf(treat)}` : 'None left'}</small>
                {treat === favourite && <span className="bond-treat-best"><Icon src={uiIcon('heart')} /> Its favourite</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <Sources />
    </Modal>
  )
}
