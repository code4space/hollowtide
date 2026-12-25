import { describe, expect, it } from 'vitest'
import { habitOf } from '../crew/habits'
import { calm, gather, live } from '../crew/live'
import { frame } from './camera'
import { Motion, type Shown } from './motion'
import { F } from '../../../life/frames'
import { seeded } from '../../../life/random'
import { groundOf, placesInView } from './seats'

const DT = 0.05

describe('motion', () => {
  // Ten minutes, frame by frame
  it.each([[1280, 720, 138], [375, 667, 281]])('never jumps from one frame to the next at %i by %i', (width, height, inset) => {
    const camera = frame(width, height, inset)
    const [ground, motion, random] = [groundOf(camera), new Motion(), seeded(4)]
    let crew = gather(['brinepup', 'hopfuse', 'bogre'].map((id) => ({ id, sprite: id, habit: habitOf(id) })), placesInView(camera, []), 14, random)
    const worst = { across: 0, up: 0, tall: 0 }
    let last = new Map<string, Shown>()
    for (let i = 0; i < 12000; i++) {
      crew = live(crew, DT, ground, random)
      const now = new Map(crew.kin.map((kin) => [kin.id, motion.show(kin, crew.time)]))
      for (const [id, kin] of now) {
        const old = last.get(id)
        if (!old) continue
        worst.across = Math.max(worst.across, Math.abs(kin.x + kin.look.dx - old.x - old.look.dx))
        worst.up = Math.max(worst.up, Math.abs(kin.y - kin.z - kin.look.lift - old.y + old.z + old.look.lift))
        worst.tall = Math.max(worst.tall, Math.abs(kin.look.tall - old.look.tall))
        // Thin before it shows the other side
        if (kin.look.flip !== old.look.flip) expect(Math.min(kin.look.thin, old.look.thin)).toBeLessThan(0.8)
      }
      last = now
    }
    expect(worst.across, 'across').toBeLessThan(13)
    expect(worst.up, 'up').toBeLessThan(13)
    expect(worst.tall, 'tall').toBeLessThan(0.15)
  })

  it('walks on its own feet and rests in its own way', () => {
    const camera = frame(1280, 720, 138)
    const [ground, motion, random] = [groundOf(camera), new Motion(), seeded(11)]
    let crew = gather(['brinepup', 'cairnox', 'hopfuse'].map((id) => ({ id, sprite: id, habit: habitOf(id) })), placesInView(camera, []), 14, random)
    const [walking, resting] = [new Map<string, Set<number>>(), new Map<string, Set<number>>()]
    let last = new Map(crew.kin.map((kin) => [kin.id, kin]))
    for (let i = 0; i < 12000; i++) {
      crew = live(crew, DT, ground, random)
      for (const kin of crew.kin) {
        const { look } = motion.show(kin, crew.time)
        const old = last.get(kin.id)!
        const moved = !kin.leap && ['walk', 'chase', 'flee'].includes(kin.act) && Math.hypot(kin.x - old.x, kin.y - old.y) > 0.2
        const seen = moved ? walking : resting
        seen.set(kin.id, (seen.get(kin.id) ?? new Set()).add(look.frame))
      }
      last = new Map(crew.kin.map((kin) => [kin.id, kin]))
    }
    for (const frames of walking.values()) expect([...frames].every((frame) => F.walk.includes(frame as never)), [...frames].join()).toBe(true)
    for (const frames of resting.values()) expect(frames.size).toBeGreaterThan(8)
  })

  it('breathes on when little motion is wanted', () => {
    const camera = frame(1280, 720, 138)
    const motion = new Motion()
    const crew = calm(gather([{ id: 'a', sprite: 'brinepup', habit: habitOf('brinepup') }], placesInView(camera, []), 14, seeded(2)))
    const frames = new Set<number>()
    for (let i = 0; i < 300; i++) {
      const { look } = motion.show(crew.kin[0]!, i * 0.1, true)
      frames.add(look.frame)
      expect([look.dx, look.lift]).toEqual([0, 0])
    }
    expect(frames.size).toBeGreaterThan(3)
  })
})
