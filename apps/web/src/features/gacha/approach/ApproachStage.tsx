import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import type { NatureId, RingView } from '@hollowtide/contracts'
import { natureIcon } from '../../../lib/art'
import { NATURE_NAMES } from '../../../lib/game'
import { prefersReducedMotion } from '../../../lib/motion'
import type { Spot } from '../../../stage/canvas'
import { Icon } from '../../../ui/Icon'
import { hintOf } from './natures'
import { Playing, type Handlers } from './Playing'
import { BEATS, type Step } from './Round'
import { spokenOf, wordOf } from './words'
import './approach.css'

interface Props extends Handlers {
  // A new list is a new approach, so keep the same one while it runs
  rings: readonly RingView[]
  nature: NatureId | null
  // Paints this guest. Leave it out where a scene behind shows one already
  sprite?: string
  name?: string
  // Said in place of what its nature does to the rings
  hint?: string
  // Ground below the guest, in pixels from the upper left corner. The middle without it
  spot?: Spot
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

const Marks = ({ rings, told }: { rings: readonly RingView[]; told: readonly Step[] }) => (
  <ol className="approach-marks" aria-hidden data-testid="approach-marks">
    {rings.map(({ decoy }, i) => {
      const verdict = told[i]?.verdict
      // A trap stays a secret until somebody steps on it
      return decoy && verdict !== 'startled' ? null : <li key={i} data-verdict={verdict} />
    })}
  </ol>
)

// The minigame. It fills its parent and knows no server
export function ApproachStage({ rings, nature, sprite, name = 'the guest', hint, spot, onStep, onAgain, onSealed, onDone, children }: Props) {
  const box = useRef<HTMLButtonElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [place, setPlace] = useState<{ x: number; y: number; glow: number } | null>(null)
  const playing = useMemo(() => new Playing({ rings, nature, sprite, calm: prefersReducedMotion }), [rings, nature, sprite])
  const { beat, told, again } = useSyncExternalStore(playing.subscribe, playing.getSnapshot)
  // A key or finger also sends a click afterwards
  const pressed = useRef(false)

  useLayoutEffect(() => playing.answer({ onStep, onAgain, onSealed, onDone }))

  const [left, top] = spot ?? []
  useLayoutEffect(() => {
    const measure = () => {
      const { clientWidth, clientHeight } = box.current!
      setPlace(playing.look(canvas.current!, [clientWidth, clientHeight], left === undefined || top === undefined ? null : [left, top]))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [playing, left, top])

  useEffect(() => {
    playing.start()
    box.current?.focus({ preventScroll: true })
    return () => playing.stop()
  }, [playing])

  const press = ({ nativeEvent }: PointerEvent | KeyboardEvent) => {
    pressed.current = true
    playing.touch(momentOf(nativeEvent))
  }
  const onPointerDown = (event: PointerEvent) => { if (event.button <= 0) press(event) }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (!event.repeat) press(event)
  }
  // Screen readers only send the click
  const onClick = ({ nativeEvent }: MouseEvent) => {
    if (!pressed.current) playing.touch(momentOf(nativeEvent))
    pressed.current = false
  }

  const last = told.at(-1)
  const style = place ? ({ '--x': `${place.x}px`, '--y': `${place.y}px`, '--glow': `${place.glow}px` } as CSSProperties) : undefined
  return (
    <div className="approach" data-focus-scope style={style} data-testid="approach">
      <button
        ref={box} type="button" className="approach-stage" data-own-focus data-testid="approach-stage"
        aria-label={`Approach ${name}. Press when a ring meets the glow. Two ticks lead up to each ring.`} aria-keyshortcuts="Space Enter"
        onPointerDown={onPointerDown} onKeyDown={onKeyDown} onClick={onClick} onContextMenu={(event) => event.preventDefault()}
      >
        <canvas ref={canvas} aria-hidden />
        {beat !== null && <span key={`beat ${beat}`} className="approach-count" aria-hidden>{beat}</span>}
        {beat === null && last && <span key={told.length} className="approach-word" data-verdict={last.verdict} aria-hidden>{wordOf(last)}</span>}
      </button>
      <div className="approach-foot">
        <p className="approach-hint">
          {nature && <Icon src={natureIcon(nature)} />}
          {again && beat !== null ? <span>You looked away, so the rings begin again.</span> : hint ? <span>{hint}</span> : <span>{nature && <strong>{NATURE_NAMES[nature]}. </strong>}{hintOf(nature)}</span>}
        </p>
        <Marks rings={rings} told={told} />
        {children}
      </div>
      <p className="sr-only" role="status" aria-live="assertive">{beat === BEATS ? 'Get ready' : last ? spokenOf(last) : ''}</p>
    </div>
  )
}
