import type { Tier } from '@hollowtide/contracts'
import { rgbOf, type RGB } from '../../../stage/canvas'

// The darkest tier shines like the held wave, never like the white of the first
const PALE: RGB = [140, 255, 222]
const known = new Map<Tier, RGB>()

// The rarity colour from the tokens, bright enough to shine
export function tierLight(tier: Tier): RGB {
  const seen = known.get(tier)
  if (seen) return seen
  const token = getComputedStyle(document.documentElement).getPropertyValue(`--rarity-${tier}`).trim()
  const color = /^#[0-9a-f]{6}$/i.test(token) ? rgbOf(token) : PALE
  const light = color[0] + color[1] + color[2] < 240 ? PALE : color
  known.set(tier, light)
  return light
}

export const css = ([r, g, b]: RGB, share = 1) => `rgb(${Math.round(r * share)} ${Math.round(g * share)} ${Math.round(b * share)})`
export const dimmed = ([r, g, b]: RGB, share: number): RGB => [Math.round(r * share), Math.round(g * share), Math.round(b * share)]
export const lifted = ([r, g, b]: RGB, share: number): RGB => [r, g, b].map((c) => Math.round(c + (255 - c) * share)) as unknown as RGB
