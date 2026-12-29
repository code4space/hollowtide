import { audio, STILL, type Loop } from '../../../audio/AudioManager'
import { OwnSounds } from '../../../audio/OwnSounds'
import { grumbles, oils } from './keepers'

// Pixels a second on the rim at which the wheel sounds as written
const WALKING = 40
// Below it nobody walks any more
const RESTS_BELOW = 20
const HUM_EVERY = 9
const FINENESS = 20

export interface Heard {
  time: number
  rolling: number
  calm: boolean
  // Where they stand, from -1 to 1
  moth: number
  keeper: number
}

// What is heard of the picture, in step with it
export class MillSounds {
  private readonly own = new OwnSounds()
  private wheel: Loop | null = null
  private rolled = 0
  private time = 0
  private hummed = -HUM_EVERY

  follow({ time, rolling, calm, moth, keeper }: Heard) {
    this.turn(calm ? 0 : rolling)
    if (this.wheel && !calm) {
      if (oils(this.time, time)) this.own.play('oilCan', { pan: moth })
      if (grumbles(this.time, time)) this.own.play('grumble', { pan: keeper })
    }
    this.time = time
  }

  // The old tide, not with every verse
  sing(pan: number) {
    if (this.time - this.hummed < HUM_EVERY) return
    this.hummed = this.time
    this.own.play('beamHum', { pan })
  }

  stop() {
    this.letGo()
    this.rolled = 0
    this.own.stop()
  }

  private turn(rolling: number) {
    const slows = rolling < this.rolled
    this.rolled = rolling
    if (!rolling) return this.letGo()
    if (slows && rolling < RESTS_BELOW) {
      if (this.wheel) this.own.play('millRest')
      return this.letGo()
    }
    if (!this.wheel && slows) return
    // Asked again after the first touch, or with the sound back on
    if (!this.wheel || this.wheel === STILL) this.wheel = audio.loop('millWheel')
    this.wheel.pace(Math.round((rolling / WALKING) * FINENESS) / FINENESS)
  }

  private letGo() {
    this.wheel?.stop()
    this.wheel = null
  }
}
