import type { NatureId, Touch } from '@hollowtide/contracts'
import type { ActName } from '../../../life/acts'

// The server draws the rings of an unknown nature like this
const UNKNOWN: NatureId = 'curious'

const HINTS: Record<NatureId, string> = {
  sleepy: 'The rings take their time. So should you.',
  shy: 'The rings hesitate before the glow. Wait for them.',
  playful: 'The rings dawdle, then rush the last stretch.',
  mischievous: 'Thorny rings are a prank. Leave them alone.',
  curious: 'The rings sway on their way in. Trust the last stretch.',
  protective: 'The rings charge at the end, with a long breath between.',
  affectionate: 'Steady rings and a wide glow. It wants this to work.',
}
export const hintOf = (nature: NatureId | null) => HINTS[nature ?? UNKNOWN]

type Answers = Record<Exclude<Touch, 'ignored'>, readonly ActName[]>
const ANSWERS: Record<NatureId, Answers> = {
  sleepy: { perfect: ['leanIn'], good: ['nod'], missed: ['yawn'], startled: ['jolt', 'yawn'] },
  shy: { perfect: ['blush'], good: ['peek'], missed: ['backAway'], startled: ['jolt', 'shrink'] },
  playful: { perfect: ['bounce'], good: ['skip'], missed: ['backAway', 'fidget'], startled: ['jolt', 'shake'] },
  mischievous: { perfect: ['pleased'], good: ['inspect'], missed: ['snicker'], startled: ['jolt', 'snicker'] },
  curious: { perfect: ['leanIn'], good: ['inspect'], missed: ['backAway', 'tilt'], startled: ['jolt', 'tiptoe'] },
  protective: { perfect: ['pleased'], good: ['inspect'], missed: ['stamp'], startled: ['jolt', 'standFront'] },
  affectionate: { perfect: ['nuzzle'], good: ['wiggle'], missed: ['backAway', 'gaze'], startled: ['jolt', 'gaze'] },
}
// A prank that nobody fell for
const FOILED: readonly ActName[] = ['sigh']
export const answerOf = (nature: NatureId | null, verdict: Touch) => (verdict === 'ignored' ? FOILED : ANSWERS[nature ?? UNKNOWN][verdict])

const STEPS: Record<Touch, number> = { perfect: 1, good: 0.5, missed: -0.35, startled: -1, ignored: 0 }
// From 0, still at the hollow, to 1, nose at the bait
export function nearnessOf(verdicts: readonly Touch[], rings: number): number {
  const way = verdicts.reduce((sum, verdict) => Math.max(0, sum + STEPS[verdict]), 0)
  return Math.min(1, way / Math.max(1, rings))
}
