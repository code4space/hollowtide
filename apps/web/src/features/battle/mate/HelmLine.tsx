import type { ReactNode } from 'react'
import { stanceIcon, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { KeyHint } from '../../../ui/KeyCap'
import type { Helm } from './useHelm'
import './helm.css'

export const HelmButton = ({ blocked, onPress }: { blocked: boolean; onPress: () => void }) => (
  <button type="button" className="helm-button" data-blocked={blocked} aria-keyshortcuts="H" aria-haspopup="true" aria-label="First mate" title="First mate" onClick={(event) => { event.stopPropagation(); onPress() }} data-testid="mate-button">
    <Icon src={stanceIcon('mate')} />
    <span className="helm-wide">First mate</span><span className="helm-narrow">Mate</span>
    <KeyHint name="h" />
  </button>
)

interface Props { helm: Helm; boarded: boolean; status?: ReactNode; onBoard: () => void }

// Whose hands are on the wheel, and what they are thinking
export function HelmLine({ helm: { on, order, stance, stances, blocked, release }, boarded, status, onBoard }: Props) {
  const name = stances.find(({ id }) => id === stance)?.name ?? 'First mate'
  if (boarded) {
    return (
      <div className="deck-line helm-line" data-on={on}>
        <Icon src={stanceIcon('mate')} size={24} className="helm-wheel" />
        <p className="helm-said"><b>First mate</b> {blocked ?? (on ? 'Give another order, or take the wheel back.' : 'Plays on until you touch a card.')}</p>
        {status}
        <Button tone="dark" size="small" className="deck-back" onClick={onBoard} aria-label="Back" data-testid="mate-back">
          <Icon src={uiIcon('arrow')} className="flip" /><span className="deck-back-text">Back</span> <KeyHint name="Escape" />
        </Button>
      </div>
    )
  }
  return (
    <div className="deck-line helm-line" data-on={on}>
      <button type="button" className="helm-order" onClick={(event) => { event.stopPropagation(); onBoard() }} aria-label={`Order: ${name}. Change it`} aria-keyshortcuts="H" data-testid="mate-order">
        <Icon src={stanceIcon('mate')} className="helm-wheel" /><span>{name}</span><KeyHint name="h" />
      </button>
      <p className="helm-news" aria-live="polite" data-testid="mate-note"><span key={order?.why} className="helm-said">{order ? order.why : 'I have the wheel.'}</span></p>
      {status}
      <Button size="small" weight="primary" onClick={(event) => { event.stopPropagation(); release() }} data-testid="mate-release"><span>Take the wheel</span> <KeyHint name="Escape" /></Button>
    </div>
  )
}
