import { useEffect, useEffectEvent, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import type { Prompt } from '../../life/Familiar'
import type { StagedPose } from '../../life/staged'
import type { Who } from '../../life/who'
import { FOOT } from './frame'
import type { DioramaPlace } from './places'
import { Theatre } from './theatre'
import './diorama.css'

interface Props {
  // Its home: an element, or 'warden'
  element: DioramaPlace
  sprite?: string | null
  view?: 'front' | 'back'
  pose?: StagedPose
  // Its nature, mood and looks, for a friend
  who?: Who
  react?: Prompt | null
  // A dark shape instead of the driftkin
  unknown?: boolean
  // 'view' shows the landscape, for a wide and low picture
  focus?: 'kin' | 'view'
  label?: string
  // Gives the driftkin a button, it leaps and shows hearts
  greeting?: string
  onGreet?: () => void
  onReady?: () => void
  className?: string
  children?: ReactNode
}

const STRANGER: Who = {}

export function Diorama({ element, sprite = null, view = 'front', pose = 'idle', unknown = false, who = STRANGER, react, focus = 'kin', label, greeting, onGreet, onReady, className = '', children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const theatre = useRef<Theatre | null>(null)
  const ready = useRef(onReady)
  useEffect(() => { ready.current = onReady })

  useLayoutEffect(() => {
    if (!box.current || !canvas.current?.getContext('2d')) return
    const show = new Theatre(canvas.current, element, () => ready.current?.())
    const [frame, onHide] = [box.current, () => (document.hidden ? show.pause() : show.play())]
    const fit = () => {
      const view = show.resize(frame.clientWidth, frame.clientHeight, focus)
      if (!view) return
      // For whoever stands on the canvas instead of in it
      frame.style.setProperty('--art', `${view.scale}px`)
      frame.style.setProperty('--foot', `${(view.top + view.height - FOOT.y) * view.scale}px`)
    }
    const measure = new ResizeObserver(fit)
    const watch = new IntersectionObserver(([entry]) => show.setSeen(entry!.isIntersecting))
    measure.observe(frame)
    watch.observe(frame)
    document.addEventListener('visibilitychange', onHide)
    fit()
    theatre.current = show
    return () => {
      measure.disconnect()
      watch.disconnect()
      document.removeEventListener('visibilitychange', onHide)
      show.close()
      theatre.current = null
    }
  }, [element, focus])

  useEffect(() => {
    theatre.current?.show({ sprite, back: view === 'back', pose, unknown, who })
  }, [sprite, view, pose, unknown, who, element, focus])

  const answer = useEffectEvent(() => { if (react) theatre.current?.react(react.kind) })
  useEffect(() => answer(), [react?.kind, react?.key])

  const look = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return
    const { left, width } = event.currentTarget.getBoundingClientRect()
    theatre.current?.look(1 - ((event.clientX - left) / width) * 2)
  }
  const greet = () => {
    theatre.current?.react('greet')
    onGreet?.()
  }

  return (
    <div ref={box} className={`diorama ${className}`} data-place={element} data-focus={focus} onPointerMove={look} onPointerLeave={() => theatre.current?.look(0)}>
      <canvas ref={canvas} className="diorama-canvas" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />
      {greeting && sprite && !unknown && <button type="button" className="diorama-greet" aria-label={greeting} onClick={greet} />}
      {children}
    </div>
  )
}
