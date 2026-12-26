import type { CSSProperties } from 'react'
import { foesOf, isRaised } from '../figure'
import { showOf } from '../registry'
import type { PropsOnStage } from '../types'
import type { lanternsOf } from './lamps'
import SHEETS from './sheets.json'

const GOOD_NIGHT = 'goodNight'
const TAIL = 'softTail'
const POSES = ['peeks', 'rises', 'leans', 'flops', 'slips'] as const
type TailPose = (typeof POSES)[number]
const { width: W, height: H, centerX: X, baseline: Y } = SHEETS.tail
// Beside whoever it lies down on
const BESIDE = 34

type Hung = ReturnType<typeof lanternsOf>

function Tail({ frame, places, scale }: PropsOnStage) {
  const { action } = frame ?? {}
  const target = action?.skillId === TAIL ? places[action.targets[0] ?? ''] : undefined
  if (!target) return null
  const { body } = target
  const cell = (pose: TailPose) => <i key={pose} data-tail={pose} style={{ backgroundPositionX: -POSES.indexOf(pose) * W * scale }} />
  const at: CSSProperties = { left: body.x + body.w / 2 + (BESIDE - X) * scale, top: body.y + body.h + (6 - Y) * scale, width: W * scale, height: H * scale }
  return <span key={action!.phase} className="lull-tail" data-act={action!.phase} style={at}>{POSES.map(cell)}</span>
}

// It has got up, and two of them did not come along
function Fallen({ battle, frame, places, scale, still }: PropsOnStage) {
  if (still || frame?.boss?.moment !== 'turns' || battle.boss?.phase !== 3) return null
  const { x, feet } = places[foesOf(battle)[0]!.id]!
  const { centerX, baseline, frames } = showOf(battle)!.sheets.dream!
  return [4, 5].map((n) => {
    const [sx, sy] = frames.idle0![`lamp${n}`]!
    const high = (baseline - sy) * scale
    return <i key={n} className="lull-fallen" style={{ left: x + (sx - centerX) * scale, top: feet - high, '--deep': `${high}px`, '--late': `${500 + (n - 4) * 260}ms` } as CSSProperties} />
  })
}

type Way = 'heavy' | 'closes' | 'opens' | 'starts'
// Those are your own lids
function lidsOf({ battle, frame }: PropsOnStage): Way | null {
  const lead = foesOf(battle)[0]!
  const { action, boss: cue } = frame ?? {}
  if (action?.skillId === GOOD_NIGHT) return action.phase === 'ready' ? 'heavy' : cue?.answered ? 'starts' : action.phase === 'strike' ? 'closes' : 'opens'
  return isRaised(lead) && battle.winner === null ? 'heavy' : null
}

export function LullNight(props: PropsOnStage & { hung: Hung }) {
  const lids = lidsOf(props)
  return (
    <>
      <Tail {...props} />
      <Fallen {...props} />
      {lids && <div className="lull-lids" data-way={lids}><i /><i /></div>}
    </>
  )
}

