import { useState, type CSSProperties, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import type { Balances, CareAct, CompanionView, CreatureView, Treat } from '@hollowtide/contracts'
import { useGetCompanionQuery } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { useBack } from '../../../input'
import { resourceIcon, uiIcon } from '../../../lib/art'
import { FOODS, GIFTS, RESOURCE_NAMES } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { ACT_NAMES, ACT_STAND_INS } from '../words'
import { Art } from './Art'

const ACTS: readonly CareAct[] = ['pet', 'feed', 'play', 'talk', 'rest', 'gift', 'practise']
const LATER: readonly CareAct[] = ['gift', 'practise']
const RADIUS = 112

const seat = (index: number, count: number): CSSProperties => {
  const angle = (index / count) * Math.PI * 2 - Math.PI / 2
  return { '--x': `${Math.round(Math.cos(angle) * RADIUS)}px`, '--y': `${Math.round(Math.sin(angle) * RADIUS)}px` } as CSSProperties
}

interface Props {
  creature: CreatureView
  balances: Balances
  // Wishes, presents and practice come later in the guide
  bonded: boolean
  // It is answering, so the wheel steps aside
  busy: boolean
  onSkip: () => void
  onCare: (act: CareAct, item?: Treat) => void
  onClose: () => void
  box: RefObject<HTMLDivElement | null>
}

export function CareWheel({ creature, balances, bonded, busy, onSkip, onCare, onClose, box }: Props) {
  const companion = useGetCompanionQuery(creature.id).data
  const [bag, setBag] = useState<'feed' | 'gift' | null>(null)
  useBack(() => (bag ? setBag(null) : onClose()))
  const acts = ACTS.filter((act) => bonded || !LATER.includes(act))

  function choose(act: CareAct) {
    if (act !== 'feed' && act !== 'gift') return onCare(act)
    audio.play('page')
    setBag(act)
  }

  return (
    <div ref={box} className="cove-wheel" role="group" aria-label={`Caring for ${creature.species.name}`} data-busy={busy || undefined} data-guide="cove-wheel" data-testid="cove-wheel">
      {bag ? (
        <Bag kind={bag} balances={balances} companion={companion} busy={busy} onPick={(item) => { setBag(null); onCare(bag, item) }} onBack={() => setBag(null)} />
      ) : (
        acts.map((act, i) => {
          const wish = companion?.wishes.find((one) => one.act === act && !one.granted)
          return (
            <button
              key={act}
              type="button"
              className="btn btn-dark cove-act"
              style={seat(i, acts.length)}
              autoFocus={i === 0}
              aria-disabled={busy || undefined}
              title={wish?.hint}
              onClick={() => (busy ? onSkip() : choose(act))}
              data-guide={`cove-${act}`}
              data-testid={`care-${act}`}
            >
              <Art src={`/icons/care/${act}.png`} standIn={uiIcon(ACT_STAND_INS[act])} />
              <span>{ACT_NAMES[act]}</span>
              {wish && <i className="cove-wish"><Icon src={uiIcon('heart')} size={24} label="It wishes for this" /></i>}
            </button>
          )
        })
      )}
      <div className="pixel cove-plate">
        <strong>{creature.species.name}</strong>
        <span>{creature.bond.rankName}</span>
        <Link to={`/collection/${creature.id}?page=bond`} onClick={() => audio.play('click')} data-testid="care-page">Its page</Link>
        <button type="button" className="btn btn-small btn-quiet" onClick={onClose} data-testid="care-close">Leave it be</button>
      </div>
    </div>
  )
}

interface BagProps { kind: 'feed' | 'gift'; balances: Balances; companion: CompanionView | undefined; busy: boolean; onPick: (item: Treat) => void; onBack: () => void }

function Bag({ kind, balances, companion, busy, onPick, onBack }: BagProps) {
  const treats: readonly Treat[] = (kind === 'feed' ? FOODS : GIFTS).filter((treat) => balances[treat] > 0)
  const favourite = kind === 'feed' ? companion?.tastes.food : companion?.tastes.gift
  return (
    <div className="pixel cove-bag" data-testid="cove-bag">
      <p>{treats.length ? (kind === 'feed' ? 'What is for lunch?' : 'What will it be?') : kind === 'feed' ? 'Your satchel holds crumbs. Search the beach for something better.' : 'Nothing to give today. Adventures bring presents home.'}</p>
      <ul>
        {treats.map((treat, i) => (
          <li key={treat}>
            <button type="button" className="slot" autoFocus={i === 0} disabled={busy} onClick={() => onPick(treat)} data-testid={`bag-${treat}`}>
              <Art src={resourceIcon(treat)} standIn={uiIcon(kind === 'feed' ? 'heart' : 'chest')} />
              <span>{RESOURCE_NAMES[treat]}</span>
              <span className="num">{balances[treat]}</span>
              {treat === favourite && <Icon src={uiIcon('heart')} label="Its favourite" />}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-small btn-quiet" autoFocus={!treats.length} onClick={onBack} data-testid="bag-back">Something else</button>
    </div>
  )
}
