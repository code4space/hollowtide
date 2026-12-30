import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Balances, Charm, EncounterView, GachaState, OddsResponse } from '@hollowtide/contracts'
import { errorMessage } from '../../../api/errors'
import { useBack, useShortcuts } from '../../../input'
import { CHARMS } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { useFeature } from '../../bond'
import { Plate } from '../join/Plate'
import { keepFocus } from '../keepFocus'
import type { Heard } from '../show/Director'
import type { Trouble } from '../show/Visit'
import { BaitOut } from './BaitOut'
import { Escaped } from './Escaped'
import { LetGo } from './LetGo'
import { Offering } from './Offering'
import { SearchPanel } from './SearchPanel'
import { SearchPlate } from './SearchPlate'
import { useCalling } from './useCalling'

interface Props {
  state: GachaState
  // Nobody new needs sums and stocks
  plain: boolean
  // Nobody while an answer is being read
  guest: EncounterView | null
  answer: { guest: EncounterView; result: Heard } | null
  odds: OddsResponse | undefined
  lead: string | null
  trouble: Trouble
  // Nothing moves, so the keys work
  rests: boolean
  laid: Charm | null
  // Turned down a moment ago
  last: Charm | null
  onSearch: (lure: Charm | null) => void
  onBait: (guest: EncounterView, charm: Charm) => void
  onEntrust: (guest: EncounterView, charm: Charm) => void
  onRetry: () => void
  onNext: () => void
  onRecipe: () => void
}

const isBroke = (balances: Balances) => CHARMS.every((charm) => balances[charm] < 1)

function Note({ trouble, state: { balances, lures, waiting }, guest }: Pick<Props, 'trouble' | 'state' | 'guest'>) {
  const journal = useFeature('journal')
  if (trouble.checking) return <p className="belt-note" role="status">The glade did not answer. Looking again before anything is spent twice.</p>
  if (trouble.error) return <p className="belt-note" data-bad role="alert">{errorMessage(trouble.error)}</p>
  if (guest && isBroke(balances) && !guest.approach) return <p className="belt-note">No charms left. {guest.species.name} will wait. {journal ? <Link to="/journal">Goals pay in charms</Link> : <Link to="/adventure">Fights pay in charms</Link>}</p>
  if (!guest && !waiting && balances.draw < 1 && lures.every(({ charm, cost }) => balances[charm] < cost)) return <p className="belt-note">Nothing left to call with. {journal ? <Link to="/journal">Fights and errands pay in searches</Link> : <Link to="/adventure">Fights pay in searches</Link>}</p>
  return null
}

interface SideProps { state: GachaState; guest: EncounterView | null; onSearch: () => void; onScatter: (() => void) | null; onRest: (() => void) | null }

// The way to somebody else, small beside whoever is here
const Side = ({ state: { balances: { draw }, waiting }, guest, onSearch, onScatter, onRest }: SideProps) => (
  <div className="belt-side">
    <p className="belt-side-word">{guest ? 'Let it go, and' : 'Once more'}</p>
    <div className="search-plates">
      <SearchPlate small draws={draw} waiting={waiting} onPress={onSearch} />
      {onScatter && <Button size="small" tone="dark" hint="b" className="scatter" onClick={onScatter} data-testid="scatter">Scatter bait</Button>}
      {onRest && <Button size="small" tone="dark" className="look-around" onClick={onRest} data-testid="look-around">Look around</Button>}
    </div>
    <p className="belt-left" data-testid="draw-count">{draw} <span>{draw === 1 ? 'search' : 'searches'} </span>left</p>
  </div>
)

export function Belt({ state, plain, guest, answer, odds, lead, trouble, rests, laid, last, onSearch, onBait, onEntrust, onRetry, onNext, onRecipe }: Props) {
  const { balances, waiting } = state
  const { question, choosesBait, canScatter, chooseBait, search, stay } = useCalling(state, guest, `${answer?.guest.id} ${guest?.id} ${guest?.refusals}`, onSearch)
  const open = guest?.approach ? guest : null
  const inside = question ? 'ask' : choosesBait ? 'search' : answer ? (answer.result.caught ? 'joined' : 'escaped') : open ? 'open' : guest ? 'guest' : 'search'

  const box = useRef<HTMLDivElement>(null)
  useEffect(() => keepFocus(box.current), [inside])

  const active = rests && !question
  // Somebody of an old party stands behind the answer
  const follows = answer !== null && state.encounter !== null
  // The full panel offers all of it already
  const scatter = canScatter && !follows && (inside === 'guest' || inside === 'joined' || inside === 'escaped') ? chooseBait : null
  const letsDo = open?.befriended && lead ? () => onEntrust(open, open.approach!.charm) : null
  useShortcuts({
    ...(!open && { r: { label: waiting || follows ? 'Next guest' : 'Search', run: follows ? onNext : () => search(null) } }),
    ...(scatter && { b: { label: 'Scatter bait instead', run: scatter } }),
    ...(letsDo && { f: { label: `Let ${lead} do it`, run: letsDo } }),
  }, { active })
  useBack(choosesBait && !question ? stay : null)

  const side = <Side state={state} guest={guest} onSearch={() => search(null)} onScatter={scatter} onRest={answer && !follows ? onNext : null} />
  const content = (): ReactNode => {
    if (question) return <LetGo guest={guest!} onStay={stay} onGo={question.yes} />
    if (inside === 'search') {
      return (
        <>
          <SearchPanel state={state} plain={plain} active={active} onSearch={search} />
          {choosesBait && <Button size="small" tone="dark" onClick={stay} className="stay-with" data-testid="stay">{guest ? `Stay with ${guest.species.name}` : 'Back'}</Button>}
        </>
      )
    }
    if (answer) {
      const Result = answer.result.caught ? Plate : Escaped
      return <><Result key={answer.guest.id} guest={answer.guest} result={answer.result} more={waiting > 0 || follows} onNext={onNext} />{!follows && side}</>
    }
    if (open) return <BaitOut guest={open} unheard={trouble.unheard} lead={lead} onGoOn={() => onBait(open, open.approach!.charm)} onAsk={onRetry} onEntrust={letsDo} />
    return (
      <>
        <Offering guest={guest!} plain={plain} patient={state.places.some(({ id, habit }) => id === guest!.place && habit.id === 'patience')} balances={balances} odds={odds} lead={lead} active={active} laid={laid} last={last} onBait={(charm) => onBait(guest!, charm)} onEntrust={(charm) => onEntrust(guest!, charm)} onRecipe={onRecipe} />
        {side}
      </>
    )
  }

  return (
    <div className="belt" ref={box} data-kind={inside}>
      <Note trouble={trouble} state={state} guest={answer ? null : guest} />
      <div className="belt-row">{content()}</div>
    </div>
  )
}
