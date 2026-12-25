import type { Step } from './Round'

export function wordOf({ verdict, off }: Step): string {
  if (verdict === 'perfect') return 'Perfect'
  if (verdict === 'good') return 'Good'
  if (verdict === 'startled') return 'Startled'
  if (verdict === 'ignored') return 'Well ignored'
  return off === null ? 'Missed' : off < 0 ? 'Too soon' : 'Too late'
}
export const spokenOf = (step: Step) => (step.verdict === 'startled' ? 'Startled. That ring was a trick' : wordOf(step))
