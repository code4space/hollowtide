import { describe, expect, it } from 'vitest'
import { Drill, type DrillKind } from './Drill'
import { endOf } from './judge'

const STEP = 20
const pass = (drill: Drill, ms: number) => { for (let at = 0; at < ms; at += STEP) drill.step(STEP) }
const until = (drill: Drill, t: number) => { while (drill.t < t) drill.step(STEP) }
// Begins with one task, everything before it is done as asked
function at(task: Drill['task'], kind: DrillKind = 'whole') {
  const drill = new Drill(kind)
  while (drill.task !== task) solve(drill)
  return drill
}
function solve(drill: Drill) {
  const { task, ring, done } = drill
  if (task !== 'thorns') {
    until(drill, ring.meets - (task === 'good' ? ring.perfect + 60 : 0))
    drill.press()
  }
  if (task === 'hold') { until(drill, endOf(ring)); drill.release() }
  while (drill.done === done) drill.step(STEP)
}

describe('the played lesson', () => {
  it('goes through every task once each is done', () => {
    const drill = new Drill('whole')
    const seen: string[] = []
    while (!drill.over) { seen.push(drill.task); solve(drill) }
    expect(seen).toEqual(['perfect', 'good', 'wait', 'thorns', 'hold'])
  })

  it('answers every wrong touch and brings the ring again, a little kinder', () => {
    const drill = new Drill('touch')
    const first = drill.ring
    until(drill, first.meets - 500)
    drill.press()
    expect(drill).toMatchObject({ say: 'again', answer: { verdict: 'missed' }, done: 0 })
    expect(drill.answer!.off).toBeLessThan(0)
    // Nothing counts while it is being told
    expect(drill.press()).toBe(false)
    pass(drill, 2000)
    expect(drill).toMatchObject({ say: 'watch', answer: null, task: 'perfect' })
    expect(drill.ring.perfect).toBeGreaterThan(first.perfect)
  })

  it('answers a touch far from any ring as well, but not a finger that bounces', () => {
    const drill = new Drill('touch')
    pass(drill, 100)
    expect(drill.press()).toBe(false)
    pass(drill, 600)
    drill.press()
    expect(drill.answer).toMatchObject({ verdict: 'missed' })
  })

  it('says so when a ring went by', () => {
    const drill = new Drill('touch')
    until(drill, drill.ring.meets + drill.ring.good + STEP)
    expect(drill).toMatchObject({ say: 'again', answer: { verdict: 'missed', off: null } })
  })

  it('wants the gold first, and then the green on purpose', () => {
    const drill = new Drill('touch')
    until(drill, drill.ring.meets - drill.ring.perfect - 60)
    drill.press()
    expect(drill).toMatchObject({ say: 'again', answer: { verdict: 'good' } })
    const second = at('good')
    until(second, second.ring.meets)
    expect(second.say).toBe('watch')
    second.press()
    expect(second).toMatchObject({ say: 'again', answer: { verdict: 'perfect' }, task: 'good' })
  })

  it('stays in the purple for a while, and any touch there is too soon', () => {
    const drill = at('wait')
    const { meets, good } = drill.ring
    until(drill, meets - good * 2)
    pass(drill, 1000)
    expect(drill).toMatchObject({ say: 'still', answer: null })
    drill.press()
    expect(drill).toMatchObject({ say: 'again', answer: { verdict: 'missed' } })
  })

  it('lets a false ring go by, and startles whoever touches it', () => {
    const drill = at('thorns')
    until(drill, 900)
    drill.press()
    expect(drill).toMatchObject({ say: 'again', answer: { verdict: 'startled' } })
    pass(drill, 2000)
    until(drill, drill.ring.meets + drill.ring.good + STEP)
    expect(drill).toMatchObject({ say: 'well', answer: { verdict: 'ignored' } })
  })

  it.each([['too early', -500, 'again'], ['in time', 0, 'well'], ['much too late', 900, 'again']])('hears when a long ring is let go %s', (_, off, said) => {
    const drill = new Drill('hold')
    until(drill, drill.ring.meets)
    drill.press()
    expect(drill).toMatchObject({ held: true, say: 'holding' })
    until(drill, endOf(drill.ring) + off)
    drill.release()
    expect(drill.say).toBe(said)
  })

  it('calls a long ring Perfect only when it began in the gold', () => {
    const drill = new Drill('hold')
    until(drill, drill.ring.meets - drill.ring.perfect - 60)
    drill.press()
    expect(drill).toMatchObject({ held: false, say: 'again', answer: { verdict: 'good' } })
  })

  it('asks nobody to hold, or to hit a hair, who can only click', () => {
    const long = new Drill('hold')
    until(long, long.ring.meets)
    long.press(long.t, true)
    expect(long.say).toBe('well')
    const first = new Drill('touch')
    until(first, first.ring.meets + first.ring.perfect + 60)
    first.press(first.t, true)
    expect(first.say).toBe('well')
  })
})
