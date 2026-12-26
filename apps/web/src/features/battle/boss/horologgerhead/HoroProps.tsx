import { useEffect, type CSSProperties } from 'react'
import { foesOf } from '../figure'
import type { PropsOnStage } from '../types'
import { SKIES } from './scene'
import SHEETS from './sheets.json'
import './horo.css'

const { centerX, baseline, frames } = SHEETS.calm
const [DIAL_X, DIAL_Y] = [frames.idle0.dial[0]! - centerX, frames.idle0.dial[1]! - baseline]
// Its jaws, seen from its feet
const JAWS = [-104, -58] as const

// Where the works fly, in pixels of the picture
const BITS = [
  [-70, -92, 0], [54, -104, 1], [-28, -120, 2], [88, -70, 3], [12, -132, 0], [-104, -58, 1], [112, -34, 2], [36, -84, 3], [-52, -46, 1], [72, -118, 0],
] as const

// Whatever has to be there at once when its moment comes
const LATER = [...SKIES, 'loose', 'halo', 'halo-wide', 'hand', 'hand-wide', 'hour', 'bits', 'front']
function useLaterPictures() {
  useEffect(() => { for (const picture of LATER) new Image().src = `/sleepers/horologgerhead/${picture}.png` }, [])
}

type Halo = 'whirls' | 'fades' | 'waits' | 'sweeps' | 'lands'
function haloOf({ frame }: PropsOnStage): Halo | null {
  const { act, share = 0 } = frame?.boss ?? {}
  if (act === 'whirls') return share === 1 ? 'fades' : 'whirls'
  if (frame?.action?.skillId !== 'twelfthStroke') return null
  return ({ ready: 'waits', strike: 'sweeps', impact: 'lands' } as const)[frame.action.phase]
}

// The great dial over the stage, and whatever flies off the small one
export function HoroProps(props: PropsOnStage) {
  const { battle, frame, places, scale, wide, still } = props
  useLaterPictures()
  const lead = foesOf(battle)[0]!
  const { x, feet } = places[lead.id]!
  const middle = { left: x + DIAL_X * scale, top: feet + DIAL_Y * scale }
  const { moment, act } = frame?.boss ?? {}
  const halo = haloOf(props)
  const bursts = !still && (act === 'chokes' || act === 'hangs' || (moment === 'turns' && battle.boss?.phase === 2))
  return (
    <div className="horo-props" data-still={still || undefined} style={{ '--s': `${scale}px` } as CSSProperties} aria-hidden>
      {halo && (
        <div className="horo-halo" data-way={halo} data-wide={wide || undefined} style={middle}>
          <i className="horo-ring" />
          <i className="horo-hand" />
        </div>
      )}
      {act === 'whirls' && !still && <i className="horo-rain" />}
      {moment === 'gathers' && battle.boss?.phase === 2 && (
        <i className="horo-hour" style={{ left: x + JAWS[0] * scale, top: feet + JAWS[1] * scale, '--x': `${(DIAL_X - JAWS[0]) * scale}px`, '--y': `${(DIAL_Y - JAWS[1]) * scale}px` } as CSSProperties} />
      )}
      {bursts && (
        <div className="horo-bits" style={middle}>
          {BITS.map(([bx, by, cell], i) => (
            <i key={i} style={{ '--x': `${bx * scale}px`, '--y': `${by * scale}px`, '--turn': `${(i % 2 ? 1 : -1) * (260 + i * 50)}deg`, '--late': `${(i % 4) * 28}ms`, backgroundPositionX: `${cell * -16 * scale}px` } as CSSProperties} />
          ))}
        </div>
      )}
    </div>
  )
}
