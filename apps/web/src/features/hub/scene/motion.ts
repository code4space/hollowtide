import type { Kin } from '../crew/kin'
import { poseOf } from './poses'

// Ready to draw: sideways values already point left or right
export interface Look { frame: number; dx: number; lift: number; wide: number; tall: number; lean: number; flip: boolean; back: boolean }
export interface Shown extends Kin { look: Look }

const [BLEND, TURN, THIN] = [0.22, 0.2, 0.3]
const SMOOTH = ['dx', 'lift', 'wide', 'tall', 'lean'] as const

interface Seen { act: string; age: number; since: number; from: Look; turned: number; was: Look; now: Look }

function lookOf(kin: Kin): Look {
  const { turn = false, dx, lean, ...rest } = poseOf(kin)
  const side = turn ? -kin.side : kin.side
  // Front rows face left, back rows face right. Turning never moves the feet.
  return { ...rest, dx: dx * kin.side, lean: lean * side, flip: kin.back ? side < 0 : side > 0, back: kin.back && !turn }
}

const faces = (a: Look, b: Look) => a.flip === b.flip && a.back === b.back

// Nobody snaps from one pose into the next
export class Motion {
  private readonly seen = new Map<string, Seen>()

  forget() {
    this.seen.clear()
  }

  still = (kin: Kin): Shown => ({ ...kin, look: lookOf(kin) })

  show(kin: Kin, time: number): Shown {
    const aim = lookOf(kin)
    const act = kin.leap ? 'leap' : kin.act
    const old = this.seen.get(kin.id) ?? { act, age: kin.age, since: -1, from: aim, turned: -1, was: aim, now: aim }
    const seen = { ...old }
    // The same act once more counts as new
    if (old.act !== act || kin.age < old.age) Object.assign(seen, { act, since: time, from: old.now })
    if (!faces(old.now, aim) && !faces(old.was, aim)) Object.assign(seen, { turned: time, was: old.now })
    const look = this.turn(this.blend(aim, seen, time), seen, time)
    if (time - seen.turned >= TURN) seen.was = aim
    this.seen.set(kin.id, { ...seen, age: kin.age, now: look })
    return { ...kin, look }
  }

  private blend(aim: Look, { from, since }: Seen, time: number): Look {
    const share = Math.min(1, (time - since) / BLEND)
    if (share >= 1) return aim
    const look = { ...aim }
    for (const key of SMOOTH) look[key] = from[key] + (aim[key] - from[key]) * share
    return look
  }

  // Thin in the middle of a turn, like a card
  private turn(aim: Look, { was, turned }: Seen, time: number): Look {
    const share = (time - turned) / TURN
    if (share >= 1) return aim
    const wide = aim.wide * (THIN + (1 - THIN) * Math.abs(1 - share * 2))
    return share < 0.5 ? { ...aim, wide, flip: was.flip, back: was.back } : { ...aim, wide }
  }
}
