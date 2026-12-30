import type { CSSProperties } from 'react'
import { foesOf, isRaised } from '../figure'
import type { PropsOnStage } from '../types'

const PULL = 'everybodyUnder'
// Where each piece of the deck flies, in pixels of the picture
const PIECES = [
  [-150, -70, 0], [-116, -126, 1], [-74, -96, 2], [-40, -160, 0], [6, -140, 1], [44, -172, 2], [82, -118, 0], [122, -90, 1], [-96, -30, 2], [104, -36, 0], [-18, -104, 1], [64, -64, 2],
] as const

// The deck comes off in pieces, the sea comes back, and the wave takes everybody under
export function HarrowMoments({ battle, frame, places, scale, still }: PropsOnStage) {
  const lead = foesOf(battle)[0]!
  const { action, boss: cue } = frame ?? {}
  const { body } = places[lead.id]!
  const turns = cue?.moment === 'turns' && !still
  const pulls = action?.skillId === PULL && action.phase !== 'ready'
  const waits = isRaised(lead) || (action?.skillId === PULL && action.phase === 'ready')
  const way = pulls ? (cue?.answered ? 'fails' : action.phase === 'strike' ? 'breaks' : 'over') : turns && battle.boss?.phase === 3 ? 'returns' : waits ? 'waits' : null
  return (
    <>
      {turns && battle.boss?.phase === 2 && (
        <div className="harrow-planks" style={{ left: body.x + body.w / 2, top: body.y + body.h * 0.4 }}>
          {PIECES.map(([x, y, cell], i) => (
            <i key={i} style={{ '--x': `${x * scale}px`, '--y': `${y * scale}px`, '--turn': `${(i % 2 ? 1 : -1) * (300 + i * 40)}deg`, '--late': `${(i % 4) * 30}ms`, backgroundPositionX: `${cell * -24 * scale}px` } as CSSProperties} />
          ))}
        </div>
      )}
      {way && <div className="harrow-wave" data-way={way} data-still={still || undefined}><i /><i /></div>}
    </>
  )
}
