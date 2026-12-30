import type { Element, EncounterView, NatureId, Tier, Touch } from '@hollowtide/contracts'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Art } from '../../../../stage/art'
import { CreatureArt, loadCreature } from '../../../../stage/creature'
import { viewFor } from '../../../../stage/view'
import { makeAnswer, makeGlade, makeGuest, makeRing } from '../../../../test/guests'
import { paper } from '../../../../test/stage'
import { Playing } from '../../approach/Playing'
import { Director, type Act } from '../../show/Director'
import { orreryLayoutFor } from './layout'
import { Orrery } from './Orrery'
import { Raster } from './Raster'
import { RING_COUNT } from './Rings'

const SCREENS = [['phone', 375, 720], ['small phone', 320, 568], ['phone on its side', 780, 360], ['tablet', 820, 1180], ['laptop', 1280, 720], ['desktop', 1920, 1080]] as const
const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const HOME: Element[] = ['gale', 'spark', 'lumen']
// Coarse, so that a whole show is over soon
const FRAME = 1 / 12
const silent = { stop: () => undefined }
const sprite = 'brinepup'

const pieces = JSON.parse(readFileSync(path.resolve('public/scenes/orrery/scene.json'), 'utf8')) as Record<string, { sheet: string }>
class Picture {
  src = ''
  width = 96
  height = 420
  decode = () => Promise.resolve()
}
const artOf = () => {
  const image = new Picture() as unknown as HTMLImageElement
  return new Art(pieces as never, Object.fromEntries(Object.values(pieces).map(({ sheet }) => [sheet, image])), image)
}

// A canvas that remembers nothing, but knows how large it is
function drawing() {
  const { context, calls } = paper()
  const dots = (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) })
  const shades = () => ({ addColorStop: () => undefined })
  Object.assign(context, { createImageData: dots, getImageData: (_x: number, _y: number, width: number, height: number) => dots(width, height), createRadialGradient: shades, createLinearGradient: shades })
  return { context, calls }
}

let isCalm = false
interface Comer { tier: Tier; element?: Element; nature?: NatureId; known?: boolean; grown?: boolean; trail?: boolean }
const guestOf = ({ tier, element = 'gale', nature = 'playful', known, grown, trail = false }: Comer): EncounterView => {
  const guest = makeGuest(tier, { nature, trail, meeting: known ? 'crew' : 'new', place: 'orrery', grown: grown ? { level: 24 } : null })
  return { ...guest, species: { ...guest.species, sprite, elements: [element] } }
}

function visit(width: number, height: number) {
  const director = new Director({ play: () => silent, jingle: () => silent, hush: () => undefined }, () => isCalm)
  const scene = new Orrery(artOf(), director)
  const { context, calls } = drawing()
  scene.look(viewFor(width, height))
  const frame = (dt = FRAME) => {
    calls.length = 0
    director.tick(dt)
    if (isCalm) scene.settle()
    else scene.step(dt)
    scene.camera()
    scene.draw(context)
  }
  // The picture of a guest arrives between two frames
  const next = async () => {
    frame()
    await null
  }
  const play = async (seconds: number) => { for (let t = 0; t < seconds; t += FRAME) await next() }
  const until = async (kind: Act['kind'], limit = 40) => {
    let t = 0
    for (; t < limit && director.act.kind !== kind; t += FRAME) await next()
    return t
  }
  // From the first call to the first moment of the reveal
  const summon = async (comer: Comer) => {
    const guest = guestOf(comer)
    director.call(null, 'orrery')
    await play(0.6)
    director.reveal(guest)
    scene.host(guest)
    await until('reveal')
    if (director.act.kind !== 'reveal') throw new Error('Nobody comes')
    return director.act.script
  }
  return { director, scene, calls, frame, play, until, summon }
}

beforeEach(async () => {
  isCalm = false
  const { context } = drawing()
  vi.stubGlobal('Image', Picture)
  vi.stubGlobal('ImageData', class { data: Uint8ClampedArray; constructor(readonly width: number, readonly height: number) { this.data = new Uint8ClampedArray(width * height * 4) } })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never)
  await loadCreature(sprite)
})
afterEach(() => vi.restoreAllMocks())

describe.each(SCREENS)('the orrery on a %s', (_, width, height) => {
  it('draws every act', async () => {
    const { director, scene, calls, play, until, summon } = visit(width, height)
    const guest = guestOf({ tier: 5, trail: true })
    scene.finding(true)
    await play(1)
    scene.point([width * 0.4, height * 0.4])
    await play(0.3)
    scene.point([width * 0.7, height * 0.3])
    await play(0.3)
    expect(scene.findingSpot()).not.toBeNull()

    await summon({ tier: 5, trail: true })
    expect(await until('rest')).toBeLessThan(20)

    director.bait(guest, 'reed')
    await play(0.6)
    const approach = { charm: 'reed' as const, rings: [makeRing(700), makeRing(1500)], length: 2300, breath: null }
    const rings = new Playing({ rings: approach.rings, elements: guest.species.elements, charm: 'reed', calm: () => isCalm })
    director.approach({ ...guest, approach }, 'reed')
    scene.attend(rings)
    for (const told of [['perfect'], ['perfect', 'good'], ['perfect', 'good', 'missed'], ['perfect', 'good', 'missed', 'startled']] as Touch[][]) {
      director.heed(told)
      await play(0.4)
    }
    director.decide(guest, 'reed')
    await play(4)
    director.answer(guest, 'reed', makeAnswer(false, makeGlade(guest)))
    await play(3)
    expect(calls.length).toBeGreaterThan(100)
  })

  it('keeps everything it stands on inside the page', () => {
    const view = viewFor(width, height)
    const { props, lamp, nook, rail, heart } = orreryLayoutFor(view)
    expect(Math.abs(nook[0])).toBeLessThan(view.width / 2)
    expect(Math.abs(lamp[0])).toBeLessThan(view.width / 2)
    expect(props.length).toBeGreaterThan(1)
    expect(rail).toBeGreaterThan(60)
    expect(heart).toBeGreaterThan(0)
  })
})

describe('a search', () => {
  it.each(TIERS.map((tier) => ({ tier, element: HOME[tier % 3]! })))('ends for tier $tier of $element', async (comer) => {
    const { until, summon } = visit(780, 360)
    const { end } = await summon(comer)
    expect(await until('rest')).toBeLessThan(end + 0.2)
  })

  it('shows whoever comes, and throws the shape of the grown ones across the dome', async () => {
    const draws = vi.spyOn(CreatureArt.prototype, 'draw')
    const seen = async (comer: Comer) => {
      const { play, until, summon } = visit(375, 720)
      draws.mockClear()
      const { entrance: { leap } } = await summon(comer)
      await play(leap - 0.1)
      const before = draws.mock.calls.length
      await until('rest')
      return { before, after: draws.mock.calls.length - before }
    }
    const [plain, grown] = [await seen({ tier: 3 }), await seen({ tier: 3, grown: true })]
    expect(plain.before).toBe(0)
    expect(plain.after).toBeGreaterThan(5)
    // Once from behind and once from the front, both are kept
    expect(grown.before).toBe(2)
  })

  it.each([{ tier: 2, known: true }, { tier: 4, grown: true }, { tier: 8, grown: true }, { tier: 7, nature: 'curious' }, { tier: 3, nature: 'sleepy' }] as Comer[])('ends for somebody else, %o', async (comer) => {
    const { until, summon } = visit(375, 720)
    const { end } = await summon(comer)
    expect(await until('rest')).toBeLessThan(end + 0.2)
  })

  it('can be skipped at any moment', async () => {
    for (const tier of [2, 8] as Tier[]) for (const share of [0.05, 0.4, 0.7, 0.95]) {
      const { director, play, until, summon } = visit(320, 568)
      const { end } = await summon({ tier })
      await play(end * share)
      for (let i = 0; i < 4; i++) {
        director.skip()
        await play(0.5)
      }
      await until('rest')
      expect(director.act.kind).toBe('rest')
      await play(0.5)
    }
  })

  it('survives a page that slept', async () => {
    const { director, frame, summon } = visit(780, 360)
    await summon({ tier: 8, element: 'spark' })
    for (let i = 0; i < 60; i++) frame(0.7)
    expect(director.act.kind).toBe('rest')
  })
})

describe('whoever answers', () => {
  const answered = async (comer: Comer, { caught = false, escaped = false }) => {
    const { director, scene, play } = visit(780, 360)
    const guest = guestOf(comer)
    scene.host(guest)
    await play(0.3)
    director.answer(guest, 'shell', makeAnswer(caught, makeGlade(null), { escaped }))
    if (escaped) scene.host(null)
    await play(8)
    return { director, scene }
  }
  it.each(['shy', 'playful', 'protective', 'sleepy'] as NatureId[])('leaves in a %s way', async (nature) => {
    expect((await answered({ tier: 3, nature }, { escaped: true })).scene.busy).toBe(false)
  })
  it.each(TIERS)('joins at tier %i', async (tier) => {
    expect((await answered({ tier, element: 'spark' }, { caught: true })).director.act.kind).toBe('answer')
  })
  it.each([0, 1, 2, 3, 4])('refuses after %i refusals', async (refusals) => {
    const { director, scene, play } = visit(375, 720)
    const guest = { ...guestOf({ tier: 4 }), refusals }
    scene.host(guest)
    director.answer(guest, 'reed', makeAnswer(false, makeGlade(guest)))
    await play(6)
    expect(scene.busy).toBe(false)
  })
})

describe('with reduced motion', () => {
  beforeEach(() => { isCalm = true })

  it('shows whoever has come at once', async () => {
    for (const tier of TIERS) {
      const { director, scene, play, until } = visit(320, 568)
      const guest = guestOf({ tier, grown: tier === 6 })
      director.call(null, 'orrery')
      await play(0.2)
      director.reveal(guest)
      scene.host(guest)
      expect(await until('rest')).toBeLessThan(2)
      await play(0.4)
    }
  })

  it('holds the lens still while somebody searches', async () => {
    const { director, calls, frame, play } = visit(1280, 720)
    director.call(null, 'orrery')
    await play(3)
    const drawn = () => {
      frame(0.4)
      return JSON.stringify(calls)
    }
    expect(drawn()).toBe(drawn())
  })
})

describe('the lens', () => {
  // The scene looks where its lens hangs while somebody comes
  const placeOf = (scene: Orrery) => {
    const { glass } = scene as unknown as { glass: { spot: readonly [number, number] } }
    return glass.spot[0]
  }

  it('stands in the right place from the first moment, when the page opens with it set', async () => {
    const { scene, play } = visit(1280, 720)
    scene.lens('gale')
    const opened = placeOf(scene)
    await play(3)
    expect(opened).toBeLessThan(-60)
    expect(placeOf(scene)).toBeCloseTo(opened, 0)
  })
  it('hangs among all the rings in the very first picture, and in the next one after it is set', () => {
    const band = vi.spyOn(Raster.prototype, 'band')
    const { scene, frame } = visit(1280, 720)
    const drawn = () => new Set(band.mock.calls.map(([{ radius }]) => radius)).size
    scene.draw(drawing().context)
    expect(drawn()).toBeGreaterThan(RING_COUNT)
    band.mockClear()
    scene.lens('gale')
    frame(1 / 60)
    expect(drawn()).toBeGreaterThan(RING_COUNT)
  })
  it('swings to another part of the sky, and back when it is cleared', async () => {
    const { scene, play } = visit(1280, 720)
    scene.lens(null)
    const rests = placeOf(scene)
    scene.lens('gale')
    expect(placeOf(scene)).toBeCloseTo(rests, 5)
    await play(4)
    expect(placeOf(scene)).toBeLessThan(rests - 60)
    scene.lens(null)
    await play(4)
    expect(placeOf(scene)).toBeCloseTo(rests, 0)
  })
  it('has a place of its own for every element of the Orrery', async () => {
    const places = await Promise.all([...HOME, null].map(async (element) => {
      const { scene } = visit(1280, 720)
      scene.lens(element)
      return Math.round(placeOf(scene))
    }))
    expect(new Set(places).size).toBe(HOME.length + 1)
  })
  it('turns at once with reduced motion', async () => {
    isCalm = true
    const { scene, play } = visit(375, 720)
    scene.lens(null)
    const rests = placeOf(scene)
    scene.lens('gale')
    await play(FRAME)
    expect(placeOf(scene)).toBeLessThan(rests - 30)
  })
  it('never holds up a search, nor what comes after it', async () => {
    const lengthOf = async (element: Element | null) => {
      const { scene, play, until, summon } = visit(780, 360)
      scene.lens(null)
      await play(1)
      scene.lens(element)
      expect(scene.busy).toBe(false)
      await summon({ tier: 3 })
      return until('rest')
    }
    expect(await lengthOf('spark')).toBeCloseTo(await lengthOf(null), 5)
  })
})

it('never keeps more than a handful of things in the air', async () => {
  const { scene, calls, frame, play } = visit(780, 360)
  const drawnNow = () => {
    frame()
    return calls.length
  }
  await play(4)
  const early = drawnNow()
  for (let i = 0; i < 240; i++) {
    scene.point([200 + ((i * 37) % 400), 60 + ((i * 13) % 150)])
    frame()
  }
  scene.point(null)
  await play(4)
  expect(drawnNow()).toBeLessThan(early * 1.6)
})
