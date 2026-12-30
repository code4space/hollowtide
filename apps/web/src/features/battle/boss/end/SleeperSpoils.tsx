import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { DeepRewards } from '@hollowtide/contracts'
import { portraitOf, uiIcon } from '../../../../lib/art'
import { Flag } from '../../../../ui/Flag'
import { Icon } from '../../../../ui/Icon'
import { Learned } from './Learned'
import './end.css'

const Won = ({ sign, over, testId, children }: { sign: ReactNode; over: string; testId?: string; children: ReactNode }) => (
  <li className="deep-won" data-testid={testId}>{sign}<span><small>{over}</small> {children}</span></li>
)

// What came up from a dive that went well
export function SleeperSpoils({ deep: { familiar, title, flag, feats, learned } }: { deep: DeepRewards }) {
  return (
    <>
      {(familiar || title || flag || feats.length > 0) && (
        <ul className="deep-haul" aria-label="Won for the first time">
          {familiar && (
            <Won sign={<img className="deep-face" src={portraitOf(familiar.species.sprite)} alt="" width={48} height={48} />} over="Came up with you" testId="dream-joined">
              <Link to={`/collection/${familiar.id}`}>{familiar.species.name}</Link>
            </Won>
          )}
          {title && <Won sign={<Icon src={uiIcon('trophy')} size={48} />} over="New title">{title}</Won>}
          {flag && <Won sign={<Flag flag={flag} large silent />} over={flag.gilded ? 'Gold thread' : 'New flag'}>{flag.name}</Won>}
          {feats.map((feat) => <Won key={feat} sign={<Icon src={uiIcon('seal')} size={48} />} over="Feat">{feat}</Won>)}
        </ul>
      )}
      {learned.length > 0 && <Learned lines={learned} />}
    </>
  )
}
