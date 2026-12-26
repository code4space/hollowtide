import type { Popup } from '../frame'

const SIZES = ['small', 'middle', 'large', 'huge'] as const
const stepOf = (weight: number) => (weight >= 0.4 ? 3 : weight >= 0.2 ? 2 : weight >= 0.08 ? 1 : 0)

// Critical speaks louder, resisted softer
export function sizeOf({ weight = 0, tone, aside }: Pick<Popup, 'weight' | 'tone' | 'aside'>) {
  const step = stepOf(weight) + (tone === 'crit' ? 1 : tone === 'resist' ? -1 : 0)
  const most = aside || tone === 'barrier' ? 1 : 3
  return SIZES[Math.max(0, Math.min(most, step))]
}
