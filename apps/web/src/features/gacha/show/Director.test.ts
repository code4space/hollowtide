import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Tier } from '@hollowtide/contracts'
import { baited, makeAnswer, makeGlade, makeGuest } from '../../../test/guests'
import { joinScriptFor } from '../join/joinScript'
import { wordsAfter } from '../join/partScript'
import { LAID, SCATTERED } from './deciding'
import { Director, type Act } from './Director'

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
const reveal = (tier: Tier) => director.reveal(makeGuest(tier))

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
    director.call(null)
    reveal(1)
    expect(now().act.kind).toBe('call')
    pass(0.5)
    expect(now().act.kind).toBe('reveal')
  })

  it('gives scattered bait the time to be found', () => {
    director.call('reed')
    reveal(1)
    pass(SCATTERED - 0.05)
    expect(now().act.kind).toBe('call')
    pass(0.1)
    expect(now().act.kind).toBe('reveal')
  })

  it('waits for a slow server and says so', () => {
    director.call(null)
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

  it('hurries a guest on to its answer', () => {
    director.decide(makeGuest(7), 'reed')
    director.answer(makeGuest(7), 'reed', makeAnswer(false, makeGlade(null)))
    pass(0.45)
    expect(now().act.kind).toBe('decide')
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

describe('an approach', () => {
  it('waits for the bait to land, however fast the server is', () => {
    director.bait(makeGuest(3), 'reed')
    director.approach(baited(makeGuest(3)), 'reed')
    pass(LAID - 0.05)
    expect(now().act.kind).toBe('bait')
    pass(0.1)
    expect(now()).toMatchObject({ act: { kind: 'approach' }, ready: false, skippable: false })
  })

  it('keeps the mood of the rings until the answer, and no longer', () => {
    director.approach(baited(makeGuest(3)), 'reed')
    director.heed(['perfect', 'startled'])
    director.decide(makeGuest(3), 'reed')
    expect(now().verdicts).toEqual(['perfect', 'startled'])
    director.leave()
    expect(now().verdicts).toEqual([])
  })

  it('ends in the same thoughts for a yes and for a no', () => {
    const answers = [true, false].map((caught) => {
      director.leave()
      director.decide(makeGuest(6), 'reed')
      const before = log.length
      director.answer(makeGuest(6), 'reed', makeAnswer(caught, makeGlade(null)))
      let frames = 0
      while (now().act.kind === 'decide') { pass(1 / 60); frames++ }
      return { frames, heard: log.slice(before).filter((name) => name === 'heart').length }
    })
    expect(answers[0]).toEqual(answers[1])
    expect(answers[0]!.heard).toBeGreaterThan(1)
  })

  it('takes about a second when the lead does it', () => {
    director.bait(makeGuest(3), 'reed')
    director.decide(makeGuest(3), 'reed', { steady: true })
    director.answer(makeGuest(3), 'reed', makeAnswer(true, makeGlade(null)))
    pass(1.05)
    expect(now().act.kind).toBe('answer')
  })

})

describe('a joining', () => {
  const join = (tier: Tier) => {
    const guest = makeGuest(tier)
    director.answer(guest, 'reed', makeAnswer(true, makeGlade(null)))
    return joinScriptFor(tier, guest.meeting !== 'crew')
  }

  it('is shown before it can be read', () => {
    const { plate } = join(8)
    pass(plate - 0.05)
    expect(now()).toMatchObject({ act: { kind: 'answer' }, told: false, ready: false, skippable: true })
    pass(0.1)
    expect(now()).toMatchObject({ told: true, skippable: false })
    director.dismiss()
    expect(now().act.kind).toBe('rest')
  })

  it('can be skipped with one press, and is greeted all the same', () => {
    for (const [tier, theme] of [[6, 'joinStars'], [7, 'joinMoon'], [8, 'joinTide']] as const) {
      director.leave()
      log = []
      join(tier)
      pass(0.45)
      expect(log).not.toContain(`theme ${theme}`)
      director.skip()
      expect(now().told).toBe(true)
      expect(log.filter((name) => name === `theme ${theme}`)).toHaveLength(1)
    }
  })

  it('goes straight to the plate for those who want less motion', () => {
    calm = true
    join(7)
    expect(now().told).toBe(true)
    expect(log).toContain('theme joinMoon')
  })

  it('marks the answer as heard at its beginning, for a reload must not show it twice', () => {
    join(6)
    expect(told).toHaveLength(1)
  })
})

describe('somebody who leaves', () => {
  it('has a moment to go before the words come', () => {
    const guest = makeGuest(4)
    director.answer(guest, 'reed', { ...makeAnswer(false, makeGlade(null)), escaped: true })
    pass(wordsAfter(guest.nature) - 0.05)
    expect(now()).toMatchObject({ told: false, skippable: true })
    director.skip()
    expect(now().told).toBe(true)
  })

  it('is no scene when it only shakes its head', () => {
    director.answer(makeGuest(4), 'reed', makeAnswer(false, makeGlade(null)))
    expect(now().told).toBe(true)
  })
})

describe('leaving', () => {
  it('lets nothing ring on, however short', () => {
    reveal(3)
    pass(20)
    expect(now().act.kind).toBe('rest')
    expect(stopped).not.toContain('boardWood')
    director.leave()
    expect(stopped).toContain('boardWood')
    director.call(null)
    director.leave()
    expect(stopped).toContain('summon')
  })

  it('ends every long sound and gives the music back', () => {
    director.call(null)
    pass(1.5)
    director.leave()
    expect(stopped).toContain('reeds')
    expect(log.at(-1)).toBe('music 1')
    expect(now()).toMatchObject({ act: { kind: 'rest' }, ready: true })
  })

  it('forgets an answer that was still to come', () => {
    director.call(null)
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
  director.call(null)
  reveal(8)
  expect(now().act.kind).toBe('rest')
  expect(told).toHaveLength(1)
  expect(now().arrived?.species.tier).toBe(8)
  expect(log).toContain('theme ancient')
  expect(log).not.toContain('breath')
})
