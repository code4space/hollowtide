import { describe, expect, it } from 'vitest'
import { habitOf } from '../crew/habits'
import { gather, live } from '../crew/live'
import { frame } from './camera'
import { Motion, type Shown } from './motion'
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
        if (kin.look.flip !== old.look.flip) expect(Math.min(kin.look.wide, old.look.wide)).toBeLessThan(0.8)
      }
      last = now
    }
    expect(worst.across, 'across').toBeLessThan(13)
    expect(worst.up, 'up').toBeLessThan(13)
    expect(worst.tall, 'tall').toBeLessThan(0.15)
  })
})
