import type { RingView } from '@hollowtide/contracts'
import type { Say, Task } from './Drill'
import type { Step } from './Round'
import { leanAt } from './zones'

const isLate = (off: number | null) => off === null || off > 0

export function wordOf({ verdict, off }: Step): string {
  if (verdict === 'perfect') return 'Perfect'
  if (verdict === 'good') return 'Good'
  if (verdict === 'startled') return 'Startled'
  if (verdict === 'ignored') return 'Well ignored'
  return isLate(off) ? 'Too late' : 'Not yet'
}

// Everything within a hair is as good as on it
const HAIR = 45
const side = (off: number) => (off < 0 ? 'early' : 'late')
const worstOf = ({ off, end }: Step) => (end !== undefined && Math.abs(end) > Math.abs(off ?? 0) ? end : off)

// How far beside it was. Null when it is not worth a word
export function besideOf(step: Step): string | null {
  const { verdict, off, end } = step
  if (verdict === 'startled') return 'That one had thorns'
  if (verdict !== 'good' && verdict !== 'missed') return null
  if (off === null) return 'It went by'
  if (verdict === 'missed') return off < 0 ? 'Just before the green' : 'Just past the green'
  if (end !== undefined && worstOf(step) === end) return `Let go a little ${side(end)}`
  return Math.abs(off) < HAIR ? null : `A touch ${side(off)}`
}
// Where on the timeline it was. Null when nobody touched
export function leanOf(step: Step, ring: Pick<RingView, 'good'>): number | null {
  const worst = worstOf(step)
  return worst === null ? null : leanAt(worst, ring)
}
export function spokenOf(step: Step): string {
  if (step.verdict === 'startled') return 'Startled. That ring had thorns'
  const beside = besideOf(step)
  return beside ? `${wordOf(step)}. ${beside}` : wordOf(step)
}

const COMES_AGAIN = 'Here it comes again.'
const ASKS: Record<Task, string> = {
  perfect: 'Touch when the ring lies on the gold.',
  good: 'Now miss it on purpose: touch on the green.',
  wait: 'Purple means hands off. Wait for the light.',
  thorns: 'This one has thorns. Let it go by.',
  hold: 'A thick ring. Touch it on the gold and keep holding.',
}
const PRAISE: Record<Task, string> = {
  perfect: 'Right on the gold.',
  good: 'Good is fine too. It just counts for less.',
  wait: 'You waited. That is most of it.',
  thorns: 'Thorns are never for you.',
  hold: 'Held to the end.',
}

export interface Line { title: string | null; text: string }
// One sentence at a time
export function lineFor(task: Task, say: Say, answer: Step | null): Line {
  if (say === 'well') return { title: answer ? wordOf(answer) : null, text: PRAISE[task] }
  if (say === 'again' && answer) return { title: wordOf(answer), text: mistakeOf(task, answer) }
  if (say === 'now') return { title: 'Now', text: ASKS[task] }
  if (say === 'still') return { title: task === 'thorns' ? 'Leave it' : 'Not yet', text: ASKS[task] }
  if (say === 'holding') return { title: 'Hold', text: 'Let go when the band is used up.' }
  if (say === 'letGo') return { title: 'Let go', text: 'Lift your finger.' }
  return { title: null, text: ASKS[task] }
}
function mistakeOf(task: Task, { verdict, off, end }: Step): string {
  if (verdict === 'startled') return `Thorns prick. ${COMES_AGAIN}`
  if (task === 'good' && verdict === 'perfect') return 'That was the gold. Try the green beside it.'
  if (task === 'hold' && end !== undefined) return `You let go too ${side(end)}. ${COMES_AGAIN}`
  if (off === null) return `It went by. ${COMES_AGAIN}`
  if (verdict === 'good') return `A little ${side(off)}. Try for the gold.`
  return `The ring was ${off < 0 ? 'still outside' : 'already past'}. ${COMES_AGAIN}`
}
