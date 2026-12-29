import type { GachaState, PlaceView } from '@hollowtide/contracts'
import { iconOf, originIcon, placeIcon, uiIcon } from '../../../lib/art'
import { formatChance } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { TypeBadge } from '../../../ui/TypeBadge'
import { formatCountdown, useNow } from '../../journal/time'
import { isHeld } from './useTravel'

type Dweller = PlaceView['kinds']['onlyHere'][number]
function Face({ species, befriended }: Dweller) {
  if (!species) return <li className="dweller" data-state="unknown"><span aria-hidden>?</span><span className="sr-only">Somebody you have never met</span></li>
  return <li className="dweller" data-state={befriended ? 'crew' : 'met'} title={species.name}><img src={iconOf(species.sprite)} alt={`${species.name}, ${befriended ? 'in your crew' : 'met before'}`} width={48} height={48} loading="lazy" /></li>
}

function Passing({ passing }: Pick<PlaceView, 'passing'>) {
  const now = useNow(60_000)
  if (!passing) return null
  const { species, endsAt } = passing
  return (
    <p className="place-line" data-testid="passing">
      {species ? <img src={iconOf(species.sprite)} alt="" width={48} height={48} /> : <span className="dweller" data-state="unknown" aria-hidden><span>?</span></span>}
      <span><strong>{species?.name ?? 'Somebody you have never met'}</strong> is passing through and comes more often. <span className="place-until">{formatCountdown(endsAt, now)} left</span></span>
    </p>
  )
}

interface Props { place: PlaceView; state: GachaState; onGo: () => void; onClose: () => void }

// Why nobody can leave now, and the way on
function Departure({ place, state: { place: here, encounter, shadows }, onGo, onClose }: Props) {
  if (place.id === here) return <p className="place-now" data-testid="you-are-here"><Icon src={uiIcon('flag')} />You are here</p>
  if (!place.open) return <p className="place-shut" data-testid="place-shut"><Icon src={uiIcon('lock')} /><span>Opens with: <strong>{place.opensWith}</strong></span></p>
  if (isHeld({ encounter, shadows })) {
    const name = encounter?.species.name
    return (
      <div className="place-held" role="status" data-testid="place-held">
        <p>{name ? `${name} came all this way to see you. Offer it something, or let it go, and then the boat is ready.` : 'Two shadows are waiting under the water. Call one of them, and then the boat is ready.'}</p>
        <Button weight="primary" onClick={onClose} data-focus-first data-testid="stay-here">{name ? `Back to ${name}` : 'Back to the water'}</Button>
      </div>
    )
  }
  return <Button weight="primary" onClick={onGo} data-focus-first data-testid="sail">Sail there</Button>
}

export function PlaceCard(props: Props) {
  const { place } = props
  const { id, name, where, tagline, elements, kinds, rare, grown, habit, look, open } = place
  return (
    <article className="place-card" aria-labelledby="place-name" data-testid="place-card" data-place={id}>
      <header>
        <img src={placeIcon(id, true)} alt="" width={96} height={96} draggable={false} />
        <div>
          <h3 id="place-name">{name}</h3>
          <p className="place-where">{where}</p>
          <p className="place-tagline">{tagline}</p>
        </div>
      </header>
      <div className="place-go"><Departure {...props} /></div>
      <div className="place-facts">
        <section className="place-habit">
          <h4>{habit.name}</h4>
          <p>{habit.text}.</p>
        </section>
        <section>
          <h4>At home here</h4>
          <p className="place-elements">{elements.map((element) => <TypeBadge key={element} element={element} />)}</p>
          <p><strong className="num">{kinds.befriended}</strong> of {kinds.all} kinds are in your crew</p>
        </section>
        {kinds.onlyHere.length > 0 && (
          <section className="place-only">
            <h4>Lives only here</h4>
            <ul className="dwellers">{kinds.onlyHere.map((one, i) => <Face key={one.species?.id ?? `stranger ${i}`} {...one} />)}</ul>
          </section>
        )}
        <section>
          <h4>How rare</h4>
          <ul className="place-chances">
            <li><i className="crest" style={{ '--tier': 6 } as React.CSSProperties} aria-hidden /><span>Tier 6 and up</span><strong className="num">{formatChance(rare)}</strong></li>
            <li><Icon src={originIcon('grown')} /><span>Somebody grown</span><strong className="num">{formatChance(grown)}</strong></li>
          </ul>
        </section>
        {open && (
          <section>
            <h4>This week</h4>
            <Passing passing={place.passing} />
            <p className="place-find" data-there={look}><i aria-hidden />{look ? 'Something still lies here to be found today' : 'You have found what there was today'}</p>
          </section>
        )}
      </div>
    </article>
  )
}
