import { useCallback, useRef } from 'react'
import type { MillView, MillWorkerView } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { pressed } from '../../../ui/feel'
import { Icon } from '../../../ui/Icon'
import type { Lit } from '../Mill'
import type { MillStage, OnPage } from '../scene/stage'
import { useMillTime } from '../scene/useMillStage'

const SEAT = 30
const REACH = 44

interface Props { stage: MillStage; shy: boolean; mill: MillView; lit: Lit; onLight: (lit: Lit) => void; onWorker: (worker: MillWorkerView) => void; onEmpty: () => void }

// Whoever is in the picture can be touched there. The board says the same to keys and readers
export function Hands({ stage, shy, mill, lit, onLight, onWorker, onEmpty }: Props) {
  const spots = useRef(new Map<string, HTMLElement>())
  const keep = (id: string) => (element: HTMLElement | null) => { if (element) spots.current.set(id, element); else spots.current.delete(id) }
  const follow = useCallback((now: MillStage) => {
    for (const [id, element] of spots.current) {
      const seat = Number(element.dataset.seat ?? NaN)
      lay(element, Number.isNaN(seat) ? now.handOnPage(id) : now.stoolOnPage(seat))
    }
  }, [])
  useMillTime(stage, follow)
  const lights = (id: string) => ({ 'data-lit': lit === id, onPointerEnter: () => onLight(id), onPointerLeave: () => onLight(null) })
  // The picture lives on while somebody speaks
  if (shy) return null
  return (
    <div className="mill-hands" aria-hidden>
      {mill.workers.map((worker) => (
        <button key={worker.id} ref={keep(worker.id)} type="button" tabIndex={-1} className="mill-hand" data-ready={worker.ready} {...lights(worker.id)} onClick={() => { pressed(); onWorker(worker) }}>
          {worker.ready ? <span className="mill-sign"><Icon src={uiIcon('check')} /></span> : <span className="mill-tag">{worker.creature.species.name}</span>}
        </button>
      ))}
      {Array.from({ length: Math.max(0, mill.places - mill.workers.length) }, (_, index) => {
        const seat = mill.workers.length + index
        return (
          <button key={`free-${seat}`} ref={keep(`free-${seat}`)} type="button" tabIndex={-1} className="mill-hand" data-seat={seat} {...lights(`free-${seat}`)} onClick={() => { pressed(); onEmpty() }}>
            <span className="mill-sign" data-free><Icon src={uiIcon('plus')} /></span>
          </button>
        )
      })}
    </div>
  )
}

function lay(element: HTMLElement, at: OnPage | null) {
  element.hidden = at === null
  if (!at) return
  const high = Math.max(REACH, at.feet - at.head)
  const wide = Math.max(REACH, Math.min(high, SEAT * 4))
  element.style.width = `${Math.round(wide)}px`
  element.style.height = `${Math.round(high)}px`
  element.style.transform = `translate(${Math.round(at.x - wide / 2)}px, ${Math.round(at.feet - high)}px)`
  element.style.zIndex = String(Math.round(at.feet))
}
