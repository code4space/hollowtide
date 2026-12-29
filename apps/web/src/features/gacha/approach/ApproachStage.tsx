import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import type { ApproachView, Charm, Element, NatureId, RingView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { natureIcon } from '../../../lib/art'
import { NATURE_NAMES } from '../../../lib/game'
import { prefersReducedMotion } from '../../../lib/motion'
import { Icon } from '../../../ui/Icon'
import type { DrillKind } from './Drill'
import { LessonFoot, LessonWords } from './LessonWords'
import { hintOf } from './natures'
import { Playing, type Handlers, type Snapshot } from './Playing'
import type { RingStage, Seen } from './ringStage'
import { BEATS, type Step } from './Round'
import { SmallStage } from './SmallStage'
import { Timeline } from './Timeline'
import { besideOf, lineFor, spokenOf, wordOf } from './words'
import './approach.css'

interface Props extends Handlers {
  // A new list is a new approach, so keep the same one while it runs
  rings: readonly RingView[]
  nature: NatureId | null
  elements: readonly Element[]
  breath?: ApproachView['breath']
  charm?: Charm
  // Shown once before the first ring that counts
  drill?: DrillKind | null
  name?: string
  // Said in place of what its nature does to the rings
  hint?: string
  // The scene that shows the guest, and where its light is seen. Without one the rings bring their own
  stage?: RingStage | null
  seen?: Seen | null
  sprite?: string
  // Stands beside the marks at the foot
  children?: ReactNode
}

// Some browsers count from another beginning
const DOUBTFUL = 1000
function momentOf(event: { timeStamp: number }) {
  const now = performance.now()
  const age = now - event.timeStamp
  return age >= 0 && age < DOUBTFUL ? event.timeStamp : now
}

interface MarksProps { rings: readonly RingView[]; told: readonly Step[]; second: number; mended: number | null }
const Marks = ({ rings, told, second, mended }: MarksProps) => (
  <ol className="approach-marks" aria-hidden data-testid="approach-marks">
    {rings.map(({ decoy, hold, opens }, i) => {
      const verdict = told[i]?.verdict
      const opensVerse = opens >= second && rings[i - 1]!.opens < second
      // A trap stays a secret until somebody steps on it
      return decoy && verdict !== 'startled' ? null : <li key={i} data-verdict={verdict} data-long={hold !== null || undefined} data-verse={opensVerse || undefined} data-mended={i === mended || undefined} />
    })}
  </ol>
)

function Word({ rings, told, tuned, held, strays }: Pick<Snapshot, 'told' | 'tuned' | 'held' | 'strays'> & { rings: readonly RingView[] }) {
  const last = told.at(-1)
  // Heard, but nothing was near
  const [heard, setHeard] = useState({ told, strays: 0 })
  if (heard.told !== told) setHeard({ told, strays })
  if (held) return <span key="held" className="approach-word" data-held aria-hidden><b>Hold</b><small>Let go when the band is used up</small></span>
  if (strays > heard.strays) return <span key={`stray ${strays}`} className="approach-word" data-verdict="stray" aria-hidden><b>Not yet</b><small>Nothing is lost</small></span>
  if (!last) return null
  const beside = besideOf(last)
  return (
    <span key={told.length} className="approach-word" data-verdict={last.verdict} aria-hidden>
      <b>{wordOf(last)}</b>
      {beside && <small>{beside}</small>}
      {(last.verdict === 'good' || last.verdict === 'missed') && last.off !== null && <Timeline step={last} ring={rings[last.ring]!} />}
      {tuned && <em className="approach-tune">In tune. The miss is forgiven</em>}
    </span>
  )
}

const speechOf = ({ beat, told, held, drill, tuned }: Snapshot) => {
  const last = told.at(-1)
  if (drill) {
    const { title, text } = lineFor(drill.task, drill.say, drill.answer)
    return title ? `${title}. ${text}` : text
  }
  if (beat === BEATS) return 'Get ready'
  if (held) return 'Hold'
  return last ? `${spokenOf(last)}${tuned ? '. In tune, the miss is forgiven' : ''}` : ''
}

// The minigame. It fills its parent and knows no server
export function ApproachStage({ rings, nature, elements, breath = null, charm, drill: wantsDrill = null, name = 'the guest', hint, stage = null, seen = null, sprite, onStep, onAgain, onSealed, onDone, onDrilled, children }: Props) {
  const box = useRef<HTMLButtonElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [own] = useState(() => (stage ? null : new SmallStage(sprite, nature, prefersReducedMotion)))
  const [place, setPlace] = useState<Seen | null>(null)
  // Whoever has passed the demonstration does not begin again for it
  const [drill] = useState(wantsDrill)
  const playing = useMemo(() => new Playing({ rings, elements, breath, charm, drill, calm: prefersReducedMotion }), [rings, elements, breath, charm, drill])
  const now = useSyncExternalStore(playing.subscribe, playing.getSnapshot)
  const { beat, told, again, breathing, mended, drill: lesson } = now
  // A key or finger also sends a click afterwards
  const pressed = useRef(false)
  // The finger or key that holds the long ring
  const holder = useRef<number | string | null>(null)

  useLayoutEffect(() => playing.answer({
    onStep: (step, verdicts) => { own?.heed(verdicts); onStep?.(step, verdicts) },
    onAgain: () => { own?.heed([]); onAgain?.() },
    onSealed, onDone, onDrilled,
  }))

  useLayoutEffect(() => {
    if (!own) return
    const measure = () => setPlace(own.look(canvas.current!, [box.current!.clientWidth, box.current!.clientHeight]))
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [own])

  const painter = stage ?? own
  useEffect(() => {
    audio.prepareCatching()
    painter?.attend(playing)
    playing.start()
    box.current?.focus({ preventScroll: true })
    return () => {
      playing.stop()
      painter?.attend(null)
    }
  }, [playing, painter])

  // Wherever the finger is lifted, and whatever takes the page away
  useEffect(() => {
    const letGo = (event: Event) => playing.release(momentOf(event))
    const lift = (event: Event, by: number | string) => { if (holder.current === null || by === holder.current) letGo(event) }
    const lifted = (event: globalThis.PointerEvent) => lift(event, event.pointerId)
    const keyed = (event: globalThis.KeyboardEvent) => { if (event.key === ' ' || event.key === 'Enter') lift(event, event.key) }
    addEventListener('pointerup', lifted)
    addEventListener('pointercancel', lifted)
    addEventListener('keyup', keyed)
    addEventListener('blur', letGo)
    return () => {
      removeEventListener('pointerup', lifted)
      removeEventListener('pointercancel', lifted)
      removeEventListener('keyup', keyed)
      removeEventListener('blur', letGo)
    }
  }, [playing])

  const press = ({ nativeEvent }: PointerEvent | KeyboardEvent, by: number | string) => {
    pressed.current = true
    const { held } = playing.getSnapshot()
    playing.touch(momentOf(nativeEvent))
    if (!held) holder.current = playing.getSnapshot().held ? by : null
  }
  const onPointerDown = (event: PointerEvent) => { if (event.button <= 0) press(event, event.pointerId) }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (!event.repeat) press(event, event.key)
  }
  // Screen readers only send the click, so long rings end by themselves
  const onClick = ({ nativeEvent }: MouseEvent) => {
    if (!pressed.current) playing.touch(momentOf(nativeEvent), true)
    pressed.current = false
  }

  const skip = () => {
    playing.skip()
    box.current?.focus({ preventScroll: true })
  }

  const at = seen ?? place
  const style = at ? ({ '--x': `${at.x}px`, '--y': `${at.y}px`, '--glow': `${at.glow}px` } as CSSProperties) : undefined
  return (
    <div className="approach" data-focus-scope style={style} data-testid="approach" data-drill={lesson?.kind}>
      <button
        ref={box} type="button" className="approach-stage" data-own-focus data-testid="approach-stage"
        aria-label={`Approach ${name}. Press when a ring lies on the gold. Two ticks lead up to each ring. Hold a thick ring until it is used up, and leave a ring with thorns alone.`} aria-keyshortcuts="Space Enter"
        onPointerDown={onPointerDown} onKeyDown={onKeyDown} onClick={onClick} onContextMenu={(event) => event.preventDefault()}
      >
        {own && !stage && <canvas ref={canvas} aria-hidden />}
        {beat !== null && <span key={`beat ${beat}`} className="approach-count" aria-hidden>{beat}</span>}
        {beat === null && !breathing && !lesson && <Word rings={rings} {...now} />}
        {breathing && <span className="approach-word" data-breath aria-hidden><b>Breathe</b><small>It shows you its other side</small></span>}
        {lesson && <LessonWords lesson={lesson} />}
      </button>
      <div className="approach-foot">
        {lesson ? <LessonFoot lesson={lesson} onSkip={skip} /> : <p className="approach-hint">
          {nature && <Icon src={natureIcon(nature)} />}
          {again && beat !== null ? <span>You looked away, so the rings begin again.</span>
            : hint ? <span>{hint}</span> : <span>{nature && <strong>{NATURE_NAMES[nature]}. </strong>}{hintOf(nature)}</span>}
        </p>}
        <Marks rings={rings} told={told} second={breath?.until ?? Infinity} mended={mended} />
        {children}
      </div>
      <p className="sr-only" role="status" aria-live="assertive">{speechOf(now)}</p>
    </div>
  )
}
