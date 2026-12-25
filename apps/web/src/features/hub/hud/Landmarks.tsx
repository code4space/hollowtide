import { useNavigate } from 'react-router-dom'
import { audio } from '../../../audio/AudioManager'
import type { Place } from '../../../lib/art'
import type { Mooring } from '../destinations'
import { frame } from '../scene/camera'

interface Props { moorings: Mooring[]; box: { width: number; height: number; inset: number }; onLight: (place: Place | null) => void }

// A second way for the mouse, the board already serves everyone else
export function Landmarks({ moorings, box, onLight }: Props) {
  const navigate = useNavigate()
  const { layout, left, top, scale } = frame(box.width, box.height, box.inset)
  return (
    <div className="landmarks" aria-hidden>
      {moorings.flatMap(({ places }) => places).map(({ place, to }) => {
        const area = layout.landmarks[place]
        if (!area) return null
        const [x, y, width, height] = area
        return (
          <span
            key={place}
            style={{ left: (x - left) * scale, top: (y - top) * scale, width: width * scale, height: height * scale }}
            onPointerEnter={() => onLight(place)}
            onPointerLeave={() => onLight(null)}
            onClick={() => { audio.play('click'); void navigate(to) }}
          />
        )
      })}
    </div>
  )
}
