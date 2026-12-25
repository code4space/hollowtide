import type { RingView } from '@hollowtide/contracts'

// Small and drawn dot by dot, then shown three times as large
export const FIELD = 96
const MIDDLE = FIELD / 2
const GLOW = 24
const WIDEST = 46
const COLORS = { glow: '#f0ae3c', lit: '#fff0a8', ring: '#fffdf5', false: '#b77fe8' }

function circle(ctx: CanvasRenderingContext2D, radius: number, color: string, dashed = false) {
  ctx.fillStyle = color
  const steps = Math.ceil(radius * 8)
  for (let i = 0; i < steps; i += 1) {
    if (dashed && Math.floor((i / steps) * 24) % 2) continue
    const angle = (i / steps) * 2 * Math.PI
    ctx.fillRect(Math.round(MIDDLE + radius * Math.cos(angle)) - 1, Math.round(MIDDLE + radius * Math.sin(angle)) - 1, 2, 2)
  }
}

export function drawRings(canvas: HTMLCanvasElement, rings: readonly RingView[], now: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, FIELD, FIELD)
  const near = rings.some(({ meets, perfect, decoy }) => !decoy && Math.abs(now - meets) <= perfect)
  circle(ctx, GLOW, near ? COLORS.lit : COLORS.glow)
  circle(ctx, GLOW + 2, near ? COLORS.lit : COLORS.glow, !near)
  for (const { opens, meets, good, decoy } of rings) {
    if (now < opens || now > meets + good) continue
    const share = (now - opens) / (meets - opens)
    // False ones are violet and full of holes
    circle(ctx, Math.max(4, WIDEST - (WIDEST - GLOW) * share), decoy ? COLORS.false : COLORS.ring, decoy)
  }
}
