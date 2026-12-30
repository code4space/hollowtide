import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { uiIcon, type Place } from '../../../lib/art'
import { hovered, pressed } from '../../../ui/feel'
import { Icon } from '../../../ui/Icon'
import type { Mooring } from '../destinations'
import { frame } from '../scene/camera'
import './landmarks.css'

interface Props { moorings: Mooring[]; box: { width: number; height: number; inset: number }; onLight: (place: Place | null) => void }

// A second way for the mouse, the board already serves everyone else
export function Landmarks({ moorings, box, onLight }: Props) {
  const navigate = useNavigate()
  const [near, setNear] = useState<Place | null>(null)
  const { layout, left, top, scale } = frame(box.width, box.height, box.inset)
  return (
    <div className="landmarks" aria-hidden>
      {moorings.flatMap(({ places }) => places).map(({ place, to, state, opensWith }) => {
        const area = layout.landmarks[place]
        if (!area) return null
        const [x, y, width, height] = area
        return (
          <span
            key={place}
            style={{ left: (x - left) * scale, top: (y - top) * scale, width: width * scale, height: height * scale }}
            data-state={state}
            onPointerEnter={(event) => { hovered(event); setNear(place); onLight(place) }}
            onPointerLeave={() => { setNear(null); onLight(null) }}
            onClick={() => { pressed(); void navigate(to) }}
          >
            {state === 'locked' && <span className="timber landmark-sign"><Icon src={uiIcon('lock')} />{near === place && opensWith}</span>}
            {state === 'new' && <span className="banner landmark-new">New</span>}
          </span>
        )
      })}
    </div>
  )
}
