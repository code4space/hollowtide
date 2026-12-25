import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Balances, Charm, EncounterView, ThrowResult, Tier } from '@hollowtide/contracts'
import { errorMessage } from '../../../api/errors'
import { useShortcuts } from '../../../input'
import { resourceIcon } from '../../../lib/art'
import { CHARMS, RESOURCE_NAMES } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { useFeature } from '../../bond'
import { keepFocus } from '../keepFocus'
import type { Trouble } from '../show/Visit'
import { countOf } from '../words'
import { CharmPockets } from './CharmPockets'
import { Joined } from './Joined'
import { LetGo } from './LetGo'
import { Rail } from './Rail'
import { SearchPlate } from './SearchPlate'

interface Props {
  // Lowest tier first
  guests: readonly EncounterView[]
  front: EncounterView | null
  balances: Balances
  partySize: number
  rareTier: Tier
  trouble: Trouble
  // Nothing moves, so the keys work
  rests: boolean
  // Phones show those who wait in the belt
  rail: boolean
  joined: { guest: EncounterView; result: ThrowResult } | null
  thrown: Charm | null
  // Turned down a moment ago
  last: Charm | null
  onOffer: (charm: Charm) => void
  onChoose: (id: string) => void
  onNext: () => void
  onSearch: (party: boolean) => void
}

const Purse = ({ balances }: { balances: Balances }) => (
  <ul className="belt-purse" aria-label="What you carry">
    <li data-testid="draw-count"><Icon src={resourceIcon('draw')} />{balances.draw}<span className="sr-only"> draws</span></li>
    {CHARMS.map((charm) => <li key={charm}><Icon src={resourceIcon(charm)} />{balances[charm]}<span className="sr-only"> {RESOURCE_NAMES[charm]}</span></li>)}
  </ul>
)

function Note({ trouble, balances, front }: Pick<Props, 'trouble' | 'balances' | 'front'>) {
  const journal = useFeature('journal')
  if (trouble.checking) return <p className="belt-note" role="status">The glade did not answer. Looking again before anything is spent twice.</p>
  if (trouble.error) return <p className="belt-note" data-bad role="alert">{errorMessage(trouble.error)}</p>
  if (front && CHARMS.every((charm) => balances[charm] < 1)) return <p className="belt-note">No charms left. {front.species.name} will wait. {journal ? <Link to="/journal">Goals pay in charms</Link> : <Link to="/adventure">Fights pay in charms</Link>}</p>
  if (balances.draw < 1) return <p className="belt-note">No draws left. {journal ? <Link to="/journal">Fights and errands pay in them</Link> : <Link to="/adventure">Fights pay in them</Link>}</p>
  return null
}

export function Belt(props: Props) {
  const { guests, front, balances, partySize, rareTier, trouble, rests, rail, joined, thrown, last, onOffer, onChoose, onNext, onSearch } = props
  const [asked, setAsked] = useState<{ party: boolean; about: string } | null>(null)
  const about = [joined?.guest.id, ...guests.map(({ id, failedThrows }) => `${id} ${failedThrows}`)].join()
  // The question is over as soon as anything changes
  const asks = asked?.about === about && !thrown ? asked : null
  const rare = guests.filter(({ species }) => species.tier >= rareTier)
  const stay = useCallback(() => setAsked(null), [])
  const box = useRef<HTMLDivElement>(null)
  const asking = asks !== null
  useEffect(() => keepFocus(box.current), [asking])

  const go = (party: boolean) => {
    setAsked(null)
    onSearch(party)
  }
  const search = (party: boolean) => {
    if (balances.draw < (party ? partySize : 1)) return
    if (rare.length) setAsked({ party, about })
    else go(party)
  }
  useShortcuts(Object.fromEntries([
    ['r', { label: 'Search', run: () => search(false) }],
    ['f', { label: `Search for ${countOf(partySize)}`, run: () => search(true) }],
    ...CHARMS.map((charm, i) => [String(i + 1), { label: `Offer a ${RESOURCE_NAMES[charm]}`, run: () => { if (!joined) onOffer(charm) } }]),
  ]), { active: rests && !asking })

  const plates = (small: boolean) => [false, true].map((party) => (
    <SearchPlate key={String(party)} party={party} price={party ? partySize : 1} draws={balances.draw} small={small} onPress={() => search(party)} />
  ))

  const inside = (): ReactNode => {
    if (asks) return <LetGo rare={rare} onStay={stay} onGo={() => go(asks.party)} />
    if (!joined && !front) {
      return (
        <>
          <p className="belt-word" data-testid="empty-state">Only rustling grass. Somebody may be listening.</p>
          <div className="search-plates">{plates(false)}</div>
          <Purse balances={balances} />
        </>
      )
    }
    return (
      <>
        {joined
          ? <Joined key={joined.guest.id} guest={joined.guest} result={joined.result} others={guests.length} onNext={onNext} />
          : front && <CharmPockets guest={front} balances={balances} thrown={thrown} last={last} onOffer={onOffer} />}
        <div className="belt-side">
          <p className="belt-side-word">{guests.length ? (guests.length > 1 ? 'Let them go, search again' : 'Let it go, search again') : 'Search again'}</p>
          <div className="search-plates" data-small>{plates(true)}</div>
          <p className="belt-left" data-testid="draw-count">{balances.draw} {balances.draw === 1 ? 'draw' : 'draws'} left</p>
        </div>
      </>
    )
  }

  return (
    <div className="belt" ref={box} data-kind={asks ? 'ask' : joined ? 'joined' : front ? 'guest' : 'empty'}>
      <Note trouble={trouble} balances={balances} front={joined ? null : front} />
      {rail && front && guests.length > 1 && !joined && !asks && <Rail guests={guests} front={front.id} size={partySize} onChoose={onChoose} />}
      <div className="belt-row">{inside()}</div>
    </div>
  )
}
