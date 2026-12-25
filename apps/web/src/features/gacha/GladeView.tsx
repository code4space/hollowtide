import { useEffect, useMemo, useRef, useState } from 'react'
import type { Charm, EncounterView, GachaState } from '@hollowtide/contracts'
import { useShortcuts } from '../../input'
import type { View } from '../../stage/view'
import { useVoices } from '../../audio/useVoices'
import { useHush } from '../guide/hush'
import { Belt } from './belt/Belt'
import { OddsBook, type Chapter } from './book/OddsBook'
import { NameBoard } from './NameBoard'
import { Others } from './Others'
import { PityRow } from './PityRow'
import { Refusal } from './Refusal'
import { RumourSlip } from './RumourSlip'
import type { Glade } from './scene/Glade'
import { keepFocus } from './keepFocus'
import { seatsFor, sizeOf } from './scene/layout'
import { sameSeats, seated, type Seats } from './seating'
import type { Snapshot } from './show/Director'
import { inOrder, isGreatest } from './show/script'
import type { Trouble, Visit } from './show/Visit'
import { SkipLayer } from './SkipLayer'
import { useHeld } from './useVisit'

interface Props { state: GachaState; visit: Visit; show: Snapshot; trouble: Trouble; glade: Glade | null; view: View }

function newsOf({ act, arrived }: Snapshot): string {
  if (act.kind === 'call') return 'Something moves in the reeds'
  if (act.kind === 'offer') return `${act.guest.species.name} looks at the charm`
  return inOrder(arrived.map(({ species }) => species)).map(({ name, tier }) => `${name}, tier ${tier}`).join('. ')
}

// Who stands where. A new friend keeps the front until it leaves
function useCompany(guests: readonly EncounterView[], friend: EncounterView | null) {
  const [chosen, choose] = useState<string | null>(null)
  const order = inOrder(guests.map((guest) => ({ guest, tier: guest.species.tier }))).map(({ guest }) => guest)
  const front = order.find(({ id }) => id === chosen) ?? order.at(-1) ?? null
  const [seats, setSeats] = useState<Seats>(new Map())
  const cast = useMemo(() => (friend ? [...guests.filter(({ id }) => id !== friend.id), friend] : guests), [guests, friend])
  const next = seated((friend ? cast : order).map(({ id }) => id), (friend ?? front)?.id ?? null, seats)
  if (!sameSeats(next, seats)) setSeats(next)
  return { order, front, cast, seats, choose }
}

export function GladeView({ state: fresh, visit, show, trouble, glade, view }: Props) {
  const { act, stage, skippable, ready, late, cheering } = show
  const unfolding = act.kind === 'call' || (act.kind === 'reveal' && stage !== 'named')
  // After the greatest only the name comes down at first
  const alone = unfolding || (act.kind === 'reveal' && isGreatest(act.script.grade))
  const state = useHeld(fresh, unfolding || act.kind === 'offer' || trouble.checking, visit.known)
  const { guests, balances, partySize, pity } = state
  const joined = act.kind === 'answer' && act.result.caught ? act : null
  const { order, front, cast, seats, choose } = useCompany(guests, joined && cheering ? joined.guest : null)
  const [chapter, setChapter] = useState<Chapter | null>(null)
  const size = sizeOf(view)
  const refused = act.kind === 'answer' && !act.result.caught ? act : null
  const rests = ready && !trouble.checking
  const refusal = front && refused?.guest.id === front.id ? <Refusal before={refused.guest} now={front} charm={refused.charm} /> : null

  useEffect(() => glade?.host(cast, seats), [glade, cast, seats])
  useHush(!rests)
  useVoices(fresh.guests.map(({ species: { sprite } }) => ({ form: sprite })))

  // Whatever covered the page took the focus with it
  const foot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (rests && !chapter) keepFocus(foot.current)
  }, [rests, act.kind, chapter, front?.id])

  const offer = (charm: Charm) => { if (front && balances[charm] > 0) void visit.offer(front, charm) }
  // Whoever comes forward ends the talk about a new friend
  const comeForward = (id: string) => {
    choose(id)
    if (joined) visit.director.dismiss()
  }
  const turn = (step: number) => {
    if (order.length < 2 || !front) return
    comeForward(order[(order.indexOf(front) + step + order.length) % order.length]!.id)
  }
  useShortcuts(Object.fromEntries([
    ...(order.length > 1 ? [['q', { label: 'The guest before', run: () => turn(-1) }], ['e', { label: 'The next guest', run: () => turn(1) }]] : []),
    ['o', { label: 'Show the odds', run: () => setChapter('who') }],
    ['v', { label: 'Everybody who came', run: () => setChapter('visitors') }],
  ]), { active: rests })

  return (
    <>
      <div className="glade-sky">
        <div className="glade-top" data-away={alone} inert={!rests}>
          <PityRow pity={pity} low={size === 'low'} onOpen={setChapter} />
        </div>
        {front && !joined && !unfolding && (
          <NameBoard key={front.id} guest={front} size={size} refused={refusal !== null}>
            {size === 'tall' && refusal}
          </NameBoard>
        )}
        {!guests.length && !joined && act.kind === 'rest' && !trouble.checking && <RumourSlip pity={pity} />}
      </div>

      {order.length > 1 && size !== 'tall' && !cheering && !alone && (
        <Others guests={order} seats={seats} spots={seatsFor(view)} inert={!rests} onChoose={comeForward} />
      )}

      <p className="sr-only" role="status">{newsOf(show)}</p>
      {late && <p className="pill glade-late" role="status">The reeds take their time today. Still listening.</p>}

      <div className="glade-foot" ref={foot} data-away={alone} inert={!rests} data-ready={rests}>
        {size !== 'tall' && refusal}
        <Belt
          guests={order} front={front} balances={balances} partySize={partySize} rareTier={pity.rareTier} trouble={trouble} rests={rests}
          rail={size === 'tall'} joined={joined} thrown={act.kind === 'offer' ? act.charm : null} last={refused?.charm ?? null}
          onOffer={offer} onChoose={comeForward} onNext={visit.director.dismiss} onSearch={(party) => void visit.search(party)}
        />
      </div>

      {skippable && <SkipLayer onSkip={() => visit.director.skip()} testId={act.kind === 'reveal' ? 'skip-search' : 'skip-throw'} />}
      {chapter && <OddsBook chapter={chapter} onTurn={setChapter} onClose={() => setChapter(null)} />}
    </>
  )
}
