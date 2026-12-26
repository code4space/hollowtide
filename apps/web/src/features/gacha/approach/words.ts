import type { DrillKind, Say } from './Drill'
import type { Step } from './Round'

export function wordOf({ verdict, off, end }: Step): string {
  if (verdict === 'perfect') return 'Perfect'
  if (verdict === 'good') return 'Good'
  if (verdict === 'startled') return 'Startled'
  if (verdict === 'ignored') return 'Well ignored'
  return off === null && end === undefined ? 'Missed' : 'Not quite'
}

// Everything within a hair is as good as on it
const HAIR = 45
const FAR = 170
const side = (off: number) => (off < 0 ? 'early' : 'late')
// How far beside it was. Null when it is not worth a word
export function besideOf({ verdict, off, end }: Step): string | null {
  if (verdict === 'startled') return 'That one had thorns'
  if (verdict !== 'good' && verdict !== 'missed') return null
  if (off === null) return 'It went by'
  if (end !== undefined && Math.abs(end) > Math.abs(off)) return `Let go a little ${side(end)}`
  if (Math.abs(off) < HAIR) return null
  // Nobody scolds a good touch
  return verdict === 'missed' && Math.abs(off) > FAR ? `Too ${side(off)}` : `A touch ${side(off)}`
}
// From -1, much too early, to 1. Null when there is nothing to show
export function leanOf({ verdict, off, end }: Step): number | null {
  if (off === null || verdict === 'startled' || verdict === 'ignored') return null
  const worst = end !== undefined && Math.abs(end) > Math.abs(off) ? end : off
  return Math.max(-1, Math.min(1, worst / 260))
}
export function spokenOf(step: Step): string {
  if (step.verdict === 'startled') return 'Startled. That ring had thorns'
  const beside = besideOf(step)
  return beside ? `${wordOf(step)}. ${beside}` : wordOf(step)
}

type Lines = Record<Say, readonly [string, string]>
const TOUCH: Lines = {
  watch: ['Watch the ring', 'It closes in on the light around your guest.'],
  now: ['Now. Press', 'Click, tap, or hit Space while it lies on the light.'],
  early: ['Not yet', 'Wait until the ring lies on the light.'],
  well: ['Just like that', 'Two ticks lead up to each one. Now for real.'],
  holding: ['', ''], short: ['', ''], letGo: ['', ''],
}
export const DRILL_WORDS: Record<DrillKind, Lines> = {
  touch: TOUCH,
  hold: {
    watch: ['A thick ring', 'Press as always, but do not let go.'],
    now: ['Press, and keep holding', 'Until the thick band is used up.'],
    early: TOUCH.early,
    holding: ['Hold', 'Watch the outer edge.'],
    short: ['A little longer', 'Press again, and hold until the band is used up.'],
    letGo: ['And let go', 'Lift your finger now.'],
    well: ['Just like that', 'Letting go a little late is fine. Now for real.'],
  },
}
