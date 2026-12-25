import type { SpritePose } from '../../ui/CreatureSprite'
import { COLUMNS, type Stance } from './kin'

const IDLE_SECONDS = 1.3
const BLINK_EVERY = 4.7
// Crouch, leap, land, and a last happy look
export const REACTION = 1.15

function reactionAt(t: number, back: boolean): Stance {
  if (t < 0.14) return { column: COLUMNS.windup, back, lift: 0, wide: 1.05, tall: 0.93 }
  if (t < 0.58) {
    const lift = Math.round(Math.sin(((t - 0.14) / 0.44) * Math.PI) * 17)
    return { column: COLUMNS.cast, back, lift, wide: 1, tall: 1 }
  }
  if (t < 0.7) return { column: COLUMNS.windup, back, lift: 0, wide: 1.06, tall: 0.92 }
  return { column: COLUMNS.cast, back, lift: 0, wide: 1, tall: 1 }
}

export function stanceAt(time: number, pose: SpritePose, back: boolean, sinceTouch: number): Stance {
  if (sinceTouch < REACTION) return reactionAt(sinceTouch, back)
  const rest = { back, lift: 0, wide: 1, tall: 1 }
  if (pose !== 'idle') return { ...rest, column: COLUMNS[pose] }
  if (time % BLINK_EVERY < 0.14) return { ...rest, column: COLUMNS.blink }
  return { ...rest, column: Math.floor((time / IDLE_SECONDS) * 6) % 6 }
}
