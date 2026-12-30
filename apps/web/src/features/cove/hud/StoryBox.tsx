import type { RefObject } from 'react'
import type { Balances } from '@hollowtide/contracts'
import { Button } from '../../../ui/Button'
import { RewardList } from '../../../ui/RewardList'

export interface Tale { text: string; title?: string; gains?: Partial<Balances>; stays?: boolean }

interface Props { tale: Tale | null; onClose: () => void; box?: RefObject<HTMLDivElement | null> }

// One thing is told at a time
export const StoryBox = ({ tale, onClose, box }: Props) => (
  <div className="cove-story" ref={box} aria-live="polite" data-testid="cove-story">
    {tale && (
      <div className="pixel" key={tale.text} data-guide="cove-story">
        <div>
          {tale.title && <h2>{tale.title}</h2>}
          <p>{tale.text}</p>
          {tale.gains && <RewardList balances={tale.gains} />}
        </div>
        {tale.stays && (
          <Button tone="orange" size="small" hint="Enter" onClick={onClose} data-testid="cove-story-close">
            Go on
          </Button>
        )}
      </div>
    )}
  </div>
)
