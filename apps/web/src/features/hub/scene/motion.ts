import type { ActName, Call } from '../../../life/acts'
import type { Shown as Look } from '../../../life/body'
import { Living } from '../../../life/living'
import type { Sign } from '../../../life/signs'
import { actOfShow } from '../../../life/temper'
import type { Act, Kin } from '../crew/kin'
import { leapTime } from '../crew/live'
import { soulOf } from '../crew/souls'

// Ready to draw: sideways values already point left or right
export interface Shown extends Kin { look: Look }

interface Seen { living: Living; doing: Doing; kin: Kin; time: number }
type Doing = Act | 'waiting' | 'rising' | 'leap'

export interface Ears {
  onCall?: (id: string, call: Call) => void
  onSign?: (id: string, sign: Sign, living: Living) => void
  heightOf?: (kin: Kin) => number | undefined
}

// What goes on until the world decides otherwise. The rest it chooses itself
const HELD: Partial<Record<Doing, ActName>> = { sleep: 'slumber', warm: 'lounge', splash: 'splash', watch: 'watch', nibble: 'nibble', tumble: 'pounce' }
const ONCE: Partial<Record<Doing, ActName>> = { look: 'look', stretch: 'stretch', shake: 'shake' }
const WALKS = new Set<Doing>(['walk', 'chase', 'flee'])
// Rows are further apart than they look
const DEEP = 1.6
const LONGEST = 0.1

function doingOf({ act, age, leap }: Kin): Doing {
  if (leap) return leap.age < 0 ? 'rising' : 'leap'
  if (age < 0) return act === 'greet' ? 'waiting' : 'rising'
  return act
}

// Gives every kin on the quay a body of its own
export class Motion {
  private readonly seen = new Map<string, Seen>()

  constructor(private readonly ears: Ears = {}) {}

  forget() {
    this.seen.clear()
  }

  show(kin: Kin, time: number, calm = false): Shown {
    const old = this.seen.get(kin.id)
    const living = old?.living ?? this.enliven(kin)
    const doing = doingOf(kin)
    // The same act once more counts as new
    if (!old || old.doing !== doing || kin.age < old.kin.age) this.begin(living, kin, doing)
    living.calm = calm
    living.be(soulOf(kin.id))
    living.height = this.ears.heightOf?.(kin) ?? living.height
    living.face(kin.side, kin.back)
    if (doing === 'rising') living.mayWalk()
    if (doing === 'leap') living.leap(Math.min(1, kin.leap!.age / leapTime(kin.leap!)))
    if (old && WALKS.has(doing)) this.walk(living, kin, old.kin)
    const look = this.pass(living, old ? time - old.time : 0)
    this.seen.set(kin.id, { living, doing, kin, time })
    return { ...kin, look }
  }

  private enliven({ id, sprite }: Kin) {
    const { onCall, onSign } = this.ears
    return new Living({ form: sprite, seed: id, ...soulOf(id) }, {
      scene: { place: 'standing' },
      onCall: (call) => onCall?.(id, call),
      onSign: (sign, living) => onSign?.(id, sign, living),
    })
  }

  private begin(living: Living, { habit }: Kin, doing: Doing) {
    living.hold(doing === 'quirk' ? actOfShow(habit.quirk.show) : (HELD[doing] ?? null))
    const once = ONCE[doing]
    if (once) living.perform(once)
    if (doing === 'greet') living.react('greet')
    if (doing === 'petted') living.react('petted')
  }

  private walk(living: Living, now: Kin, before: Kin) {
    const distance = Math.hypot(now.x - before.x, (now.y - before.y) * DEEP)
    if (distance > 0.01) living.travel(distance, now.act === 'walk' ? 'walk' : 'run')
  }

  // Slow frames are shown in small steps
  private pass(living: Living, seconds: number) {
    for (let left = seconds; left > LONGEST; left -= LONGEST) living.step(LONGEST)
    return living.step(seconds % LONGEST)
  }
}
