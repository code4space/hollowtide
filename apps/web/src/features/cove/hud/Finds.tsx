import { useState } from 'react'
import type { FindView } from '@hollowtide/contracts'
import { Button } from '../../../ui/Button'
import { Modal } from '../../../ui/Modal'
import { FindPicture } from './FindPicture'

export const FindCard = ({ find, onClose }: { find: FindView; onClose: () => void }) => (
  <Modal title={find.name} onClose={onClose} testId="cove-find">
    <div className="cove-find">
      <FindPicture id={find.id} scale={6} />
      <p>{find.text}</p>
      <Button weight="primary" onClick={onClose} data-focus-first data-testid="cove-find-keep">Put it on the shelf</Button>
    </div>
  </Modal>
)

export function FindShelf({ finds, onClose }: { finds: readonly FindView[]; onClose: () => void }) {
  const [shown, setShown] = useState(finds[0])
  return (
    <Modal title="Your shelf" onClose={onClose} testId="cove-shelf">
      <div className="cove-shelf">
        <ul>
          {finds.map((find, i) => (
            <li key={find.id}>
              <button type="button" className="slot" aria-pressed={find.id === shown?.id} aria-label={find.name} onClick={() => setShown(find)} data-focus-first={i === 0 || undefined}>
                <FindPicture id={find.id} />
              </button>
            </li>
          ))}
        </ul>
        {shown && (
          <div aria-live="polite">
            <h3>{shown.name}</h3>
            <p>{shown.text}</p>
          </div>
        )}
      </div>
    </Modal>
  )
}
