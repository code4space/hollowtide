import { useEffect } from 'react'
import { audio } from '../../audio/AudioManager'
import { bondIcon, rankIcon } from '../../lib/art'
import { Button } from '../../ui/Button'
import { CreatureImage } from '../../ui/CreatureImage'
import { Icon } from '../../ui/Icon'
import { Modal } from '../../ui/Modal'
import type { RankUpNews } from './useRankUps'
import { CHANGES } from './words'
import './rankUp.css'

interface Props {
  news: RankUpNews
  // How many more follow
  waiting?: number
  onNext: () => void
  onSkip?: () => void
}

export function RankUp({ news: { creature: { species }, step: { rank, name, gifts } }, waiting = 0, onNext, onSkip = onNext }: Props) {
  useEffect(() => void audio.play('levelUp', { pitch: 0.9 + rank * 0.05 }), [rank])
  return (
    <Modal title={`${species.name} is ${name}`} onClose={onSkip} testId="rank-up">
      <div className="bond-rise" key={rank}>
        <div className="bond-rise-pair" aria-hidden>
          <span className="bond-rise-face"><CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} size="portrait" alt="" /></span>
          <Icon src={rankIcon(rank)} size={72} />
        </div>
        {/* Enter must not close it by accident */}
        <p className="bond-rise-change" tabIndex={-1} data-focus-first>{CHANGES[rank]}</p>
        {gifts.length > 0 && (
          <>
            <h3>From now on</h3>
            <ul className="bond-rise-gifts">
              {gifts.map((gift) => (
                <li key={gift.kind}>
                  <Icon src={bondIcon(gift.kind)} size={48} />
                  <p><b>{gift.name}</b> {gift.text}</p>
                </li>
              ))}
            </ul>
          </>
        )}
        <Button weight="primary" onClick={onNext} data-testid="rank-up-next">{waiting ? 'And there is more' : 'Carry on together'}</Button>
      </div>
    </Modal>
  )
}
