import type { CSSProperties } from 'react'
import { foesOf } from '../figure'
import type { PropsOnStage } from '../types'
import { browOf } from './scene'
import { Bolt } from './Strikes'

// Where the dust goes, in pixels of the picture
const PUFFS = [
  [-168, -14, 0], [-136, -44, 1], [-104, -26, 2], [-84, -74, 0], [-52, -52, 1], [-24, -88, 2], [14, -70, 0], [44, -92, 1], [78, -60, 2], [104, -78, 0], [128, -34, 1], [158, -48, 2], [184, -16, 0], [-60, -12, 2], [66, -14, 1],
] as const
// One on its head, then two more further back. Two flashes, no more
const HITS = [[-20, -40, 0, 0], [58, 0, 2, 380], [122, -60, 1, 380]] as const

// It is always larger than the stage
export function TempestMoments({ battle, frame, places, scale, still }: PropsOnStage) {
  const lead = foesOf(battle)[0]!
  const { x, feet } = places[lead.id]!
  const { boss: cue } = frame ?? {}
  const pose = cue?.poses?.[lead.id]
  const turns = cue?.moment === 'turns' && !still ? battle.boss?.phase : null
  return (
    <>
      {cue?.moment === 'wakes' && frame?.entrance === 'sleeper' && pose === 'cloud' && <i className="tempest-within" style={{ left: x + browOf(1)[0] * scale, top: feet - 52 * scale }} />}
      {cue?.moment === 'gathers' && battle.boss?.phase === 1 && !still && <div className="tempest-room"><i className="tempest-passing" data-first /></div>}
      {turns === 2 && <div className="tempest-room"><i className="tempest-passing" /><i className="tempest-passing" data-far /></div>}
      {turns === 3 && <div className="tempest-room tempest-halves"><i /><i /></div>}
      {cue?.moment === 'falls' && pose === 'struck' && HITS.map(([dx, dy, look, late]) => <Bolt key={dx} x={x + dx * scale} y={feet + dy * scale} look={look} late={late} />)}
      {cue?.moment === 'falls' && pose === 'daze' && (
        <div className="tempest-crash" style={{ left: x + 20 * scale, top: feet + 14 * scale }}>
          <b />
          {PUFFS.map(([dx, dy, cell], i) => <i key={i} style={{ '--x': `${dx * scale}px`, '--y': `${dy * scale}px`, '--late': `${(i % 4) * 25}ms`, '--cell': cell } as CSSProperties} />)}
        </div>
      )}
    </>
  )
}
