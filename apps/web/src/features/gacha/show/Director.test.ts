import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Tier } from '@hollowtide/contracts'
import { makeAnswer, makeGlade, makeGuest } from '../../../test/guests'
import { Director, type Act } from './Director'
import { cheerFor } from './throwing'

let calm: boolean
let log: string[]
let stopped: string[]
let told: Act[]
let director: Director

const voice = (name: string) => ({ stop: () => { stopped.push(name) } })
const sounds = {
  play: (name: string) => { log.push(name); return voice(name) },
  jingle: (name: string) => { log.push(`theme ${name}`); return voice(name) },
  hush: (level: number) => { log.push(`music ${level}`) },
}
const pass = (seconds: number, step = 1 / 60) => { for (let t = 0; t < seconds - 1e-9; t += step) director.tick(step) }
const now = () => director.getSnapshot()
const reveal = (...tiers: Tier[]) => director.reveal(tiers.map((tier) => makeGuest(tier)))

beforeEach(() => {
  // The test turns the clock by hand
  vi.stubGlobal('requestAnimationFrame', () => 1)
  vi.stubGlobal('cancelAnimationFrame', () => undefined)
  calm = false
  log = []
  stopped = []
  told = []
  director = new Director(sounds, () => calm, (act) => told.push(act))
})

describe('a search', () => {
  it('lets the reeds move for a moment, however fast the server is', () => {
    director.call(false)
    reveal(1)
    expect(now().act.kind).toBe('call')
    pass(0.5)
    expect(now().act.kind).toBe('reveal')
  })

  it('waits for a slow server and says so', () => {
    director.call(false)
    pass(2.8)
    expect(now()).toMatchObject({ late: false, ready: false, skippable: false })
    pass(0.4)
    expect(now().late).toBe(true)
    reveal(1)
    expect(now()).toMatchObject({ late: false, act: { kind: 'reveal' } })
  })

  it('is not free again until the guest has a name and the last tap is over', () => {
    reveal(1)
    const { script } = now().act as Extract<Act, { kind: 'reveal' }>
    pass(script.named - 0.05)
    expect(now().ready).toBe(false)
    pass(0.1)
    expect(now()).toMatchObject({ stage: 'named', ready: false })
    pass(0.5)
    expect(now()).toMatchObject({ act: { kind: 'rest' }, ready: true })
  })

  it('counts a guest as seen once it has a name, and only once', () => {
    reveal(4)
    const { script } = now().act as Extract<Act, { kind: 'reveal' }>
    pass(script.named - 0.05)
    expect(told).toHaveLength(0)
    pass(2)
    expect(told).toHaveLength(1)
  })
})

describe('skipping', () => {
  it('ignores a tap that comes too early', () => {
    reveal(1)
    director.skip()
    expect(now().act.kind).toBe('reveal')
    pass(0.45)
    director.skip()
    expect(now().act.kind).toBe('rest')
  })

  it('takes two taps for somebody rare, and never in silence', () => {
    reveal(7)
    pass(0.5)
    director.skip()
    expect(now().act.kind).toBe('reveal')
    director.skip()
    expect(now().act.kind).toBe('reveal')
    pass(0.45)
    expect(log).toContain('theme legend')
    director.skip()
    expect(now().act.kind).toBe('rest')
    // It rings on instead of starting again
    expect(log.filter((name) => name === 'theme legend')).toHaveLength(1)
    expect(stopped).not.toContain('legend')
    expect(log.at(-1)).toBe('music 1')
  })

  it('hurries a charm on to its answer', () => {
    director.offer(makeGuest(7), 'reed')
    director.answer(makeGuest(7), 'reed', makeAnswer(false, makeGlade([])))
    pass(0.45)
    expect(now().act.kind).toBe('offer')
    director.skip()
    expect(now().act.kind).toBe('answer')
  })

  it('makes hasty tappers wait a little, but not forever', () => {
    reveal(1)
    pass(0.45)
    director.skip()
    for (let i = 0; i < 8; i++) { pass(0.2); director.fidget() }
    expect(now().ready).toBe(false)
    for (let i = 0; i < 4; i++) { pass(0.2); director.fidget() }
    pass(0.4)
    expect(now().ready).toBe(true)
  })
})

describe('an offered charm', () => {
  it('beats the same for a yes and for a no', () => {
    const answers = [true, false].map((caught) => {
      director.leave()
      director.offer(makeGuest(6), 'reed')
      const before = log.length
      director.answer(makeGuest(6), 'reed', makeAnswer(caught, makeGlade([])))
      let seconds = 0
      while (now().act.kind === 'offer') { pass(1 / 60); seconds++ }
      return { seconds, heard: log.slice(before).filter((name) => name === 'charmShake').length }
    })
    expect(answers[0]).toEqual(answers[1])
    expect(answers[0]!.heard).toBe(3)
  })

  it('holds the new friend until it has been glad', () => {
    director.offer(makeGuest(8), 'moon')
    director.answer(makeGuest(8), 'moon', makeAnswer(true, makeGlade([])))
    pass(0.7)
    expect(now()).toMatchObject({ act: { kind: 'answer' }, cheering: true })
    pass(cheerFor(8))
    expect(now().cheering).toBe(false)
    director.dismiss()
    expect(now().act.kind).toBe('rest')
  })
})

describe('leaving', () => {
  it('ends every long sound and gives the music back', () => {
    director.call(false)
    pass(1.5)
    director.leave()
    expect(stopped).toContain('reeds')
    expect(log.at(-1)).toBe('music 1')
    expect(now()).toMatchObject({ act: { kind: 'rest' }, ready: true })
  })

  it('forgets an answer that was still to come', () => {
    director.call(false)
    reveal(8)
    director.leave()
    pass(2)
    expect(now().act.kind).toBe('rest')
    expect(told).toHaveLength(0)
  })
})

it('goes on where it was after the tab has slept', () => {
  let frame: FrameRequestCallback = () => undefined
  vi.stubGlobal('requestAnimationFrame', (next: FrameRequestCallback) => { frame = next; return 1 })
  reveal(8)
  frame(performance.now() + 60_000)
  expect(director.t).toBeLessThanOrEqual(0.1)
})

it('shows everything at once to those who want less motion', () => {
  calm = true
  director.call(true)
  reveal(3, 8)
  expect(now().act.kind).toBe('rest')
  expect(told).toHaveLength(1)
  expect(now().arrived).toHaveLength(2)
  expect(log).toContain('theme ancient')
  expect(log).not.toContain('breath')
})
