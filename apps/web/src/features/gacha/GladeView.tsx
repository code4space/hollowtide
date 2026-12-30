import { useEffect, useRef, useState } from 'react'
import type { GachaState, ShadowView } from '@hollowtide/contracts'
import { useGetOddsQuery } from '../../api/endpoints'
import { useVoices } from '../../audio/useVoices'
import { useShortcuts } from '../../input'
import type { View } from '../../stage/view'
import { useHush } from '../guide/hush'
import { ApproachStage } from './approach/ApproachStage'
import { Belt } from './belt/Belt'
import { RecipeSheet } from './belt/Recipe'
import { OddsBook, type Chapter } from './book/OddsBook'
import { PlanSheet } from './calling/PlanSheet'
import { RunPanel } from './calling/RunPanel'
import { useMate } from './calling/useMate'
import { ChanceMeter } from './ChanceMeter'
import { useFurniture } from './furniture'
import { FindSlip } from './habit/FindSlip'
import { Glint } from './habit/Glint'
import { HollowRow } from './habit/HollowRow'
import { ShadowPanel } from './habit/ShadowPanel'
import { Shapes } from './habit/Shapes'
import { useFind } from './habit/useFind'
import { useWaters } from './habit/useWaters'
import { keepFocus } from './keepFocus'
import { NameBoard } from './NameBoard'
import { Notice } from './Notice'
import { PityRow } from './PityRow'
import { Refusal } from './Refusal'
import { RumourSlip } from './RumourSlip'
import type { HollowScene } from './scene/hollow'
import { sizeOf } from './scene/layout'
import type { Snapshot } from './show/Director'
import { drillFor, learn } from './show/memory'
import { isGreatest } from './show/script'
import type { Trouble, Visit } from './show/Visit'
import { SkipLayer } from './SkipLayer'
import { Arrival } from './travel/Arrival'
import { Crossing } from './travel/Crossing'
import { TravelChart } from './travel/TravelChart'
import { placeIn, useTravel } from './travel/useTravel'
import { useLead } from './useLead'
import { useHeld } from './useVisit'
import { RARITY_NAMES } from '../roster/rarity'
import { grownWords, MEETING_NOTES } from './words'

interface Props { state: GachaState; visit: Visit; show: Snapshot; trouble: Trouble; glade: HollowScene | null; view: View }

function newsOf({ act, arrived, told }: Snapshot): string {
  if (act.kind === 'call') return act.lure ? 'You scatter bait. Something moves in the reeds' : 'Something moves in the reeds'
  if (act.kind === 'bait') return `${act.guest.species.name} looks at the bait`
  if (act.kind === 'decide') return `${act.guest.species.name} is thinking about it`
  if (act.kind === 'answer' && act.join) return told ? `${act.guest.species.name} is coming with you` : ''
  if (!arrived) return ''
  const { species: { name, tier, elements }, meeting, trail, favoured, grown } = arrived
  return [`${name}, ${RARITY_NAMES[tier]}, tier ${tier}, ${elements.join(' and ')}`, MEETING_NOTES[meeting], grown && grownWords(name, grown.level), trail && 'It came back.', favoured && 'The tide of the day brought it.'].filter(Boolean).join(' ')
}

const shadowsNews = ({ tier }: NonNullable<GachaState['shadows']>) => `Two shadows, both ${RARITY_NAMES[tier].toLowerCase()}. Which one do you call?`

export function GladeView({ state: fresh, visit, show, trouble, glade, view }: Props) {
  const { act, stage, skippable, ready, late, told, verdicts } = show
  const unfolding = act.kind === 'call' || (act.kind === 'reveal' && stage !== 'named')
  // The answer is shown first, and read after
  const performing = act.kind === 'answer' && !told
  const thinking = act.kind === 'bait' || act.kind === 'approach' || act.kind === 'decide' || performing
  // After the greatest only the name comes down at first
  const alone = unfolding || performing || act.kind === 'approach' || (act.kind === 'reveal' && isGreatest(act.script.grade))
  const { mate, run } = useMate()
  const calling = run !== null && run.state !== 'over'
  const held = useHeld(fresh, unfolding || thinking || trouble.checking || trouble.rising || calling, visit.known)
  const { knows, scatters } = useFurniture(held)
  const state = scatters ? held : { ...held, lures: [] }
  const { data: odds } = useGetOddsQuery()
  const lead = useLead()
  const [chapter, setChapter] = useState<Chapter | null>(null)
  const [recipe, setRecipe] = useState(false)
  const [planning, setPlanning] = useState(false)
  const [looked, setLooked] = useState<ShadowView['index'] | null>(null)
  const travel = useTravel(fresh)
  const find = useFind()
  const place = placeIn(state, state.place)!
  const size = sizeOf(view)
  // Asked again after every touch, for the view comes closer
  const seen = act.kind === 'approach' ? glade?.seen() : null
  const drill = act.kind === 'approach' && act.guest.approach ? drillFor(act.guest.approach, fresh.standing) : null

  const settled = act.kind === 'answer' && (act.result.caught || act.result.escaped) ? act : null
  const answer = told ? settled : null
  const joined = answer?.result.caught === true
  const refused = act.kind === 'answer' && !settled ? act : null
  // Whoever comes next waits until the answer has been read
  const guest = answer ? null : state.encounter
  const standing = settled ? (settled.result.caught ? settled.guest : null) : guest
  // Something else than the hollow has the page
  const instead = travel.crossing ? 'crossing' : travel.arrival ? 'arrival' : calling ? 'calling' : find.found ? 'find' : null
  const elsewhere = instead !== null
  const rests = ready && !trouble.checking && !trouble.rising
  const idle = rests && !elsewhere && act.kind === 'rest' && !state.encounter
  const foot = useRef<HTMLDivElement>(null)
  // Only what can be shown at once
  const mayLook = idle && run === null
  const waters = useWaters(glade, state, { look: place.look && knows, lens: place.lens }, view, foot)
  const refusal = guest && refused?.guest.id === guest.id ? <Refusal before={refused.guest} now={guest} charm={refused.charm} result={refused.result} /> : null

  useEffect(() => glade?.host(standing), [glade, standing])
  const isSecret = thinking || act.kind === 'answer' || trouble.checking
  useHush(isSecret, 'gone')
  useHush(!rests || elsewhere)
  useHush(act.kind !== 'rest' || guest !== null || state.shadows !== null || elsewhere, 'aside')
  useVoices(fresh.encounter ? [{ form: fresh.encounter.species.sprite }] : [])

  const covered = chapter !== null || recipe || planning || travel.chart !== null
  // Whatever covered the page took the focus with it
  useEffect(() => {
    if (rests && !covered) keepFocus(foot.current)
  }, [rests, act.kind, covered, guest?.id, state.shadows?.id, instead, run?.state])

  const thank = () => { mate.dismiss(); if (run?.arrival) travel.tell(run.arrival) }
  const callShadow = (index: ShadowView['index']) => { setLooked(index); void visit.callShadow(index) }
  useShortcuts({ t: { label: 'Travel to another hollow', run: () => travel.openChart() }, ...(waters.glint && mayLook && { l: { label: 'Look at what glints', run: () => void find.lookAround() } }), o: { label: 'Show the odds', run: () => setChapter('who') }, v: { label: 'Everybody who came', run: () => setChapter('visitors') } }, { active: rests && knows && !elsewhere })

  const belt = () => {
    if (travel.arrival) return <Arrival place={travel.arrival} onEnd={travel.close} />
    // Also over somebody who waits, until the player takes over
    if (run && (calling || !run.end?.waiting || run.end.waiting === guest?.id)) return <RunPanel run={run} onStop={mate.stop} onDone={thank} onAgain={() => { thank(); setPlanning(true) }} />
    if (find.found) return <FindSlip find={find.found} onPocket={find.pocket} />
    if (state.shadows) return <ShadowPanel shadows={state.shadows} active={rests && !covered} looked={looked} onLook={setLooked} onCall={callShadow} error={trouble.error} />
    return (
      <>
        {idle && knows && <HollowRow place={place} odds={odds} active={!covered} onOdds={() => setChapter('who')} onMate={() => setPlanning(true)} />}
        <Belt
          state={state} plain={!knows} guest={guest} answer={answer} odds={odds} lead={lead} trouble={trouble} rests={rests && !covered} laid={act.kind === 'bait' ? act.charm : null} last={refused?.charm ?? null}
          onSearch={(lure) => void visit.search(lure)} onBait={(who, charm) => void visit.begin(who, charm)} onEntrust={(who, charm) => void visit.entrust(who, charm)} onRetry={() => void visit.retry()}
          onNext={visit.next} onRecipe={() => setRecipe(true)}
        />
      </>
    )
  }

  return (
    <>
      <div className="glade-sky">
        <div className="glade-top" data-away={alone || thinking || joined || elsewhere} inert={!rests || elsewhere}>
          {knows && <PityRow state={state} low={size === 'low'} onOpen={setChapter} onTravel={() => travel.openChart()} />}
        </div>
        {guest && !unfolding && !thinking && <NameBoard key={guest.id} guest={guest} size={size}>{size === 'tall' && refusal}</NameBoard>}
        {knows && idle && !state.shadows && <><Notice state={state} /><RumourSlip /></>}
      </div>
      {idle && state.shadows && <Shapes spots={waters.shapes} looked={looked} onLook={setLooked} onCall={callShadow} />}
      {mayLook && waters.glint && <Glint at={waters.glint} busy={find.isLooking} onPress={() => void find.lookAround()} />}

      {guest && !unfolding && !thinking && <span className="glade-guest" data-guide-keep="actor" aria-hidden />}

      <p className="sr-only" role="status">{run?.end?.text ?? find.found?.text ?? (idle && state.shadows ? shadowsNews(state.shadows) : newsOf(show))}</p>
      {late && <p className="pill glade-late" role="status">The reeds take their time today. Still listening.</p>}

      {act.kind === 'approach' && act.guest.approach && (
        <div className="glade-approach">
          <ApproachStage
            rings={act.guest.approach.rings} breath={act.guest.approach.breath} charm={act.charm} nature={act.guest.nature} elements={act.guest.species.elements} name={act.guest.species.name}
            stage={glade} seen={seen} sprite={act.guest.species.sprite} drill={drill}
            onDrilled={learn} onStep={(_, told) => visit.director.heed(told)} onAgain={() => visit.director.heed([])} onSealed={visit.seal} onDone={(touches) => void visit.finish(touches)}
          >
            <ChanceMeter guest={act.guest} charm={act.charm} verdicts={verdicts} rules={odds} />
          </ApproachStage>
        </div>
      )}

      <div className="glade-foot" ref={foot} data-away={alone || act.kind === 'decide'} inert={!rests} data-ready={rests}>
        {size !== 'tall' && refusal}
        {belt()}
      </div>

      {skippable && <SkipLayer onSkip={() => visit.director.skip()} testId={act.kind === 'reveal' ? 'skip-search' : 'skip-answer'} />}
      {chapter && <OddsBook chapter={chapter} state={state} onTurn={setChapter} onClose={() => setChapter(null)} />}
      {planning && <PlanSheet state={state} odds={odds} onClose={() => setPlanning(false)} onStart={(draft) => { setPlanning(false); mate.start(draft) }} />}
      {travel.chart && <TravelChart state={state} start={travel.chart} error={travel.error} onGo={(id) => void travel.sail(id)} onClose={travel.close} />}
      {travel.crossing && <Crossing {...travel.crossing} />}
      {recipe && guest && <RecipeSheet guest={guest} odds={odds} onClose={() => setRecipe(false)} />}
    </>
  )
}
