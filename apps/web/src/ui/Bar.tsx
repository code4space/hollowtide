import { percentOf } from '../lib/game'
import './bar.css'

type BarKind = 'hp' | 'exp' | 'momentum' | 'barrier'

const COLORS: Record<BarKind, string> = {
  hp: 'var(--c-hp)', exp: 'var(--c-exp)', momentum: 'var(--c-momentum)', barrier: 'var(--c-barrier)',
}
const LOW = 25
const HALF = 50
const COUNTABLE = 12

interface Props {
  label: string
  value: number
  max: number
  // hp turns amber, then red, and pulses when low
  kind?: BarKind
  color?: string
  overlay?: { value: number; color: string }
  // Notches, one per step for small numbers
  ticks?: number
  size?: 'small' | 'normal' | 'big'
}

function colorOf(kind: BarKind, share: number) {
  if (kind !== 'hp' || share > HALF) return COLORS[kind]
  return share > LOW ? 'var(--c-hp-mid)' : 'var(--c-hp-low)'
}

const reach = (share: number) => ({ transform: `translateX(${share - 100}%)` })

export function Bar({ label, value, max, kind = 'exp', color, overlay, ticks = max <= COUNTABLE ? max : 4, size = 'normal' }: Props) {
  const share = percentOf(value, max)
  return (
    <div
      className="bar"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      data-size={size}
      data-low={kind === 'hp' && value > 0 && share <= LOW}
      data-full={share >= 100}
    >
      <span className="bar-ghost" style={reach(share)} />
      <span className="bar-fill" style={{ ...reach(share), background: color ?? colorOf(kind, share) }} />
      {overlay && overlay.value > 0 && (
        <span className="bar-over" style={{ ...reach(percentOf(overlay.value, max)), background: overlay.color }} />
      )}
      {ticks > 1 && <span className="bar-ticks" style={{ backgroundSize: `${100 / ticks}% 100%` }} />}
    </div>
  )
}
