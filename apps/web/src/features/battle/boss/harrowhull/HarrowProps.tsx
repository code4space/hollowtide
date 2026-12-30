import { useState, type CSSProperties } from 'react'
import { foesOf, isRaised } from '../figure'
import { turnsUntil } from '../tell'
import type { PropsOnStage } from '../types'
import { HarrowMoments } from './HarrowMoments'
import SHEETS from './sheets.json'
import './harrow.css'

const DROP = 'anchorDrop'
const ANCHOR_ARM = 1
// Where it ends up beside whoever stepped aside
const ASIDE = 46
const HANGS = { over: 10, eachTurn: 7, most: 4 }
const { width: W, height: H, centerX: RING_X, baseline: RING_Y } = SHEETS.anchor

type Way = 'hangs' | 'falls' | 'lies' | 'stuck'

// Over whoever is marked, with its chain, its shadow, and where it ends up
function Anchor({ battle, frame, places, scale, still }: PropsOnStage) {
  const arm = foesOf(battle)[ANCHOR_ARM]
  const { action } = frame ?? {}
  const drops = action?.skillId === DROP ? action : undefined
  const raised = arm && isRaised(arm)
  // Once answered, only the arm itself is reached
  const struck = drops?.targets.find((id) => battle.units.some((unit) => unit.id === id && unit.side === 0))
  const marked = struck ?? (raised ? arm.intent!.targetId : null)
  const [last, setLast] = useState<string | null>(null)
  if (marked && marked !== last) setLast(marked)

  const way: Way | null = drops && drops.phase !== 'ready' ? (frame?.boss?.answered ? 'stuck' : drops.phase === 'strike' ? 'falls' : 'lies') : marked || drops ? 'hangs' : arm?.broken && arm.hp > 0 ? 'stuck' : null
  const target = places[marked ?? last ?? '']
  if (!way || !arm || battle.winner !== null) return null
  const home = places[arm.id]!
  const grip = SHEETS.anchorarm.frames.raised0.grip
  const left = target ? target.body.x + target.body.w / 2 : home.x - 78 * scale
  const ground = target ? target.body.y + target.body.h : home.feet + 14 * scale
  const waits = way === 'hangs' ? Math.min(HANGS.most, turnsUntil(battle, arm.id) ?? 0) : 0
  const x = Math.round(left + (way === 'stuck' ? ASIDE * scale : 0))
  const y = Math.round(way === 'hangs' ? (target?.body.y ?? ground) - (H - RING_Y + HANGS.over - HANGS.eachTurn * (HANGS.most - waits) * 0.5) * scale - (drops ? 8 * scale : 0) : ground - (H - RING_Y - (way === 'stuck' ? 12 : 4)) * scale)
  const shadow = way === 'hangs' ? 0.5 + 0.5 * (1 - waits / HANGS.most) : 1
  return (
    <div className="harrow-anchors" data-way={way} data-still={still || undefined}>
      {way !== 'stuck' && <i className="harrow-shadow" style={{ left, top: ground, scale: shadow }} />}
      <div className="harrow-anchor" style={{ transform: `translate3d(${x}px, ${y}px, 0)` }}>
        <i className="harrow-chain" data-swings={way === 'hangs' || undefined} />
        <i className="harrow-iron" style={{ left: -RING_X * scale, top: -RING_Y * scale, width: W * scale, height: H * scale }} />
      </div>
      {way === 'hangs' && <i className="harrow-chain harrow-held" style={{ left: home.x + (grip[0]! - SHEETS.anchorarm.centerX) * scale, top: home.feet + (grip[1]! - SHEETS.anchorarm.baseline) * scale }} />}
    </div>
  )
}

export function HarrowProps(props: PropsOnStage) {
  return (
    <div className="harrow-props" style={{ '--s': `${props.scale}px` } as CSSProperties} aria-hidden>
      <Anchor {...props} />
      <HarrowMoments {...props} />
    </div>
  )
}
