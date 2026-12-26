import { useCallback, useEffect, useRef } from 'react'
import type { BattleView, DrillView } from '@hollowtide/contracts'
import { useBack } from '../../../input'
import { Pointer } from '../../guide/Pointer'
import { useHush } from '../../guide/hush'
import type { Spot } from '../../battle/deck/gate'
import { standFor, type Box } from './boxes'
import { askedPlaces, deckPlace, handTop, placeOf, placesOf } from './places'
import { SpeechCard } from './SpeechCard'
import { Spotlight } from './Spotlight'
import type { Drill, Speech } from './useDrill'
import './drill.css'

// Everything a drill adds on top of the fight
export function DrillLayer({ lesson }: { lesson: Drill }) {
  const { battle, drill, speech, asks, refusal, praise, forget, goOn } = lesson
  useHush(Boolean(drill))
  if (!battle || !drill) return null
  return (
    <>
      {speech && <Told key={`${battle.version} ${keyOf(speech)}`} battle={battle} drill={drill} speech={speech} onNext={goOn} />}
      {asks && <Spotlight scene={`${battle.version} asks`} soft find={() => askedPlaces(battle, asks)} spare={stripPlace} />}
      {refusal && <Refusal key={refusal.count} at={refusal.at} text={refusal.text} onDone={forget} />}
      {praise && <Praise key={praise.turn} at={praise.at} />}
    </>
  )
}

const keyOf = (speech: Speech) => (speech.kind === 'page' ? speech.at : speech.kind)
const stripPlace = () => [...document.querySelectorAll<HTMLElement>('.drill-strip')]

function stand(shelf: HTMLElement | null, lights: Box[]) {
  const card = shelf?.firstElementChild as HTMLElement | null
  if (!shelf || !card) return
  const view = { width: document.documentElement.clientWidth, height: window.innerHeight }
  const deckTop = (stripPlace()[0] ?? deckPlace())?.getBoundingClientRect().top ?? view.height
  shelf.style.transform = `translateY(${standFor({ width: card.offsetWidth, height: card.offsetHeight }, lights, deckTop, view)}px)`
}

function Told({ battle, drill, speech, onNext }: { battle: BattleView; drill: DrillView; speech: Speech; onNext: () => void }) {
  const shelf = useRef<HTMLDivElement>(null)
  const look = speech.kind === 'page' ? speech.page.look : null
  const settle = useCallback((lights: Box[]) => stand(shelf.current, lights), [])
  return (
    <>
      {/* First, so the light finds it when it is drawn */}
      <div ref={shelf} className="drill-shelf">
        <SpeechCard speech={speech} isFree={drill.free !== null && drill.pages.length === 0} onNext={onNext} />
      </div>
      <Spotlight scene={`${battle.version} ${keyOf(speech)}`} find={() => (look ? placesOf(battle, look) : [])} onMove={settle} />
    </>
  )
}

// Why not this, right where it was pressed
function Refusal({ at, text, onDone }: { at: Spot; text: string; onDone: () => void }) {
  useBack(onDone)
  useEffect(() => {
    window.addEventListener('pointerdown', onDone)
    return () => window.removeEventListener('pointerdown', onDone)
  }, [onDone])
  return (
    <Pointer find={() => placeOf(at)} rest={deckPlace} shelf={handTop} label="Not this" testId="drill-refusal">
      <p role="alert">{text}</p>
    </Pointer>
  )
}

function Praise({ at }: { at: Spot }) {
  const mark = useRef<HTMLSpanElement>(null)
  // Stays where it was earned, whoever moves
  const spot = useRef(at)
  useEffect(() => {
    const box = placeOf(spot.current)?.getBoundingClientRect()
    if (!box || !mark.current) return
    Object.assign(mark.current.style, { left: `${Math.round(box.left)}px`, top: `${Math.round(box.top)}px`, width: `${Math.round(box.width)}px`, height: `${Math.round(box.height)}px` })
    mark.current.dataset.on = 'true'
  }, [])
  return <span ref={mark} className="drill-praise" aria-hidden data-testid="drill-praise"><i /><i /></span>
}
