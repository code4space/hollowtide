import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Balances, Charm, EncounterView, GachaState, OddsResponse } from '@hollowtide/contracts'
import { errorMessage } from '../../../api/errors'
import { useBack, useShortcuts } from '../../../input'
import { CHARMS, formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { useFeature } from '../../bond'
import { adviceFor, chanceAt, STEADY } from '../chance'
import { keepFocus } from '../keepFocus'
import type { Heard } from '../show/Director'
import type { Trouble } from '../show/Visit'
import { isLastTry, triesLeft } from '../words'
import { Baits } from './Baits'
import { BaitOut } from './BaitOut'
import { Escaped } from './Escaped'
import { Joined } from './Joined'
import { LetGo } from './LetGo'
import { Recipe } from './Recipe'
import { SearchPanel } from './SearchPanel'
import { SearchPlate } from './SearchPlate'

interface Props {
  state: GachaState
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

interface Asked { lure: Charm | null; about: string }

export function Belt(props: Props) {
  const { state, guest, answer, odds, lead, trouble, rests, laid, last, onSearch, onBait, onEntrust, onRetry, onNext, onRecipe } = props
  const { balances, lures, waiting, pity: { rareTier } } = state
  const about = `${answer?.guest.id} ${guest?.id} ${guest?.refusals}`
  // A question is over as soon as anything changes
  const [asked, setAsked] = useState<Asked | null>(null)
  const [scatters, setScatters] = useState('')
  const asks = guest && asked?.about === about ? asked : null
  const calling = !guest || scatters === about
  const open = guest?.approach ? guest : null
  const steady = guest && !open && guest.meeting === 'crew' && lead ? adviceFor(guest, balances) : null
  const stay = useCallback(() => { setAsked(null); setScatters('') }, [])
  const box = useRef<HTMLDivElement>(null)
  const inside = asks ? 'ask' : answer ? 'answer' : open ? 'open' : calling ? 'search' : 'guest'
  useEffect(() => keepFocus(box.current), [inside])

  const precious = guest !== null && (guest.species.tier >= rareTier || guest.trail || guest.meeting === 'new')
  const go = (lure: Charm | null) => {
    stay()
    onSearch(lure)
  }
  const search = (lure: Charm | null) => {
    const price = lure ? lures.find(({ charm }) => charm === lure) : undefined
    const affordable = waiting > 0 || (price ? balances[price.charm] >= price.cost : balances.draw > 0)
    if (!affordable || open) return
    if (precious) setAsked({ lure, about })
    else go(lure)
  }
  const bait = (charm: Charm) => { if (guest && balances[charm] > 0) onBait(guest, charm) }
  const entrust = () => {
    const charm = open ? open.approach!.charm : steady
    if (guest && charm && guest.meeting === 'crew') onEntrust(guest, charm)
  }

  const canScatter = !waiting && lures.some(({ charm, cost }) => balances[charm] >= cost)
  const keys: [string, string, () => void][] = [
    ...(!open ? [['r', waiting ? 'Next guest' : 'Search', () => search(null)] satisfies [string, string, () => void]] : []),
    ...(guest && !open && canScatter ? [['b', 'Scatter bait instead', () => setScatters(calling ? '' : about)] satisfies [string, string, () => void]] : []),
    ...((guest && !open && !calling) ? CHARMS.map((charm, i): [string, string, () => void] => [String(i + 1), `Offer a ${RESOURCE_NAMES[charm]}`, () => bait(charm)]) : []),
    ...(calling && !open && !waiting ? lures.map(({ charm }, i): [string, string, () => void] => [String(i + 1), `Scatter ${RESOURCE_NAMES[charm]}s`, () => search(charm)]) : []),
    ...(guest?.meeting === 'crew' && (steady || open) ? [['f', `Let ${lead} do it`, entrust] satisfies [string, string, () => void]] : []),
    ...(guest && !open && !calling ? [['i', 'What the chance is made of', onRecipe] satisfies [string, string, () => void]] : []),
  ]
  useShortcuts(Object.fromEntries(keys.map(([key, label, run]) => [key, { label, run }])), { active: rests && !asks })
  useBack(guest && scatters === about && !asks ? stay : null)

  const side = (
    <div className="belt-side">
      <p className="belt-side-word">{guest ? 'Let it go, and' : 'Once more'}</p>
      <div className="search-plates">
        <SearchPlate small draws={balances.draw} waiting={waiting} onPress={() => search(null)} />
        {canScatter && guest && <Button size="small" tone="dark" hint="b" className="scatter" onClick={() => setScatters(about)} data-testid="scatter">Scatter bait</Button>}
      </div>
      <p className="belt-left" data-testid="draw-count">{balances.draw} <span>{balances.draw === 1 ? 'search' : 'searches'} </span>left</p>
    </div>
  )

  const content = (): ReactNode => {
    if (asks) return <LetGo guest={guest!} onStay={stay} onGo={() => go(asks.lure)} />
    if (answer) {
      const Result = answer.result.caught ? Joined : Escaped
      return <><Result key={answer.guest.id} guest={answer.guest} result={answer.result} more={waiting > 0 || state.encounter !== null} onNext={onNext} />{!state.encounter && side}</>
    }
    if (open) return <BaitOut guest={open} unheard={trouble.unheard} lead={lead} onGoOn={() => onBait(open, open.approach!.charm)} onAsk={onRetry} onEntrust={entrust} />
    if (calling) return <><SearchPanel state={state} onSearch={search} />{guest && <Button size="small" tone="dark" onClick={stay} className="stay-with" data-testid="stay">Stay with {guest.species.name}</Button>}</>
    return (
      <>
        <div className="belt-main">
          <div className="belt-facts">
            {steady && <Button tone="green" hint="f" className="entrust" onClick={entrust} data-testid="entrust">Let {lead} do it<span className="entrust-chance">{RESOURCE_NAMES[steady].replace(' Charm', '')}, {formatChance(chanceAt(guest, steady, STEADY, odds))}</span></Button>}
            <Recipe guest={guest} onOpen={onRecipe} />
            <p className="tries" data-last={isLastTry(guest) || undefined} data-testid="tries">
              {Array.from({ length: guest.attempts }, (_, i) => <i key={i} data-used={i < guest.refusals || undefined} aria-hidden />)}
              <span>{triesLeft(guest)}</span>
            </p>
          </div>
          <Baits guest={guest} balances={balances} advice={adviceFor(guest, balances)} laid={laid} last={last} rules={odds?.charms} onChoose={bait} />
        </div>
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
