// How a body is moved about, in pixels of the creature. Plain numbers, so any two can be mixed
export interface Body {
  // Along the ground and up into the air
  dx: number
  lift: number
  // Sideways for each pixel of height
  lean: number
  wide: number
  tall: number
}
export const UPRIGHT: Body = { dx: 0, lift: 0, lean: 0, wide: 1, tall: 1 }
// Standing there, for scenes that only need a picture
export const AT_REST: Shown = { ...UPRIGHT, frame: 0, flip: false, back: false, thin: 1 }
export const BODY_KEYS = ['dx', 'lift', 'lean', 'wide', 'tall'] as const

// Ready to draw
export interface Shown extends Body {
  frame: number
  // Front rows look left, back rows look right
  flip: boolean
  back: boolean
  // Below 1 while it turns round, like a card
  thin: number
}

export const combine = (a: Body, b: Body, share: number): Body => ({
  dx: a.dx + b.dx * share, lift: a.lift + b.lift * share, lean: a.lean + b.lean * share, wide: a.wide + b.wide * share, tall: a.tall + b.tall * share,
})
export const gapBetween = (a: Body, b: Body): Body => ({ dx: a.dx - b.dx, lift: a.lift - b.lift, lean: a.lean - b.lean, wide: a.wide - b.wide, tall: a.tall - b.tall })

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))
export const ease = (share: number) => { const t = clamp(share); return t * t * (3 - 2 * t) }
