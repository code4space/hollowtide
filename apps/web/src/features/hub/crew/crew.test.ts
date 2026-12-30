import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { frame } from '../scene/camera'
import { FLOOR } from '../scene/layouts'
import { seeded } from '../../../life/random'
import { groundOf, isCovered, placesInView } from '../scene/seats'
import type { Cover } from '../viewport'
import { HABITS, habitOf } from './habits'
import { doing, type Crew } from './kin'
import { attend, calm, gather, live, notice, pet, type Member } from './live'
import { freePlaces, pickPlace } from './mind'
import { clash } from './places'
import { blocked, route, type Ground } from '../../../life/ground'

const member = (sprite: string, id = sprite): Member => ({ id, sprite, habit: habitOf(sprite) })
const TEAMS = [['brinepup', 'hopfuse', 'kettlewren'], ['bogre', 'borealynx', 'dolmenace'], ['quarrat', 'prismite', 'sporrow'], ['bellowhale', 'hedgerow', 'nudibaron']]

// Width, height, what the board covers, then plate, team button and call as measured in the browser
type View = [width: number, height: number, inset: number, covers: Cover[]]
const box = (left: number, top: number, right: number, bottom: number): Cover => ({ left, top, right, bottom })
const VIEWS: View[] = [
  [375, 667, 281, [box(18, 18, 243, 70), box(14, 86, 89, 122), box(98, 86, 142, 122), box(257, 14, 361, 58), box(14, 403, 361, 471)]],
  [375, 812, 306, [box(18, 18, 243, 70), box(220, 86, 361, 122), box(257, 14, 361, 58), box(14, 524, 361, 592)]],
  [768, 1024, 306, [box(21, 21, 351, 125), box(15, 145, 149, 181), box(645, 15, 753, 122), box(113, 736, 655, 876)]],
  [1024, 768, 138, [box(18, 18, 348, 109), box(14, 125, 148, 161), box(722, 130, 1002, 375), box(904, 14, 1010, 121)]],
  [1280, 720, 138, [box(18, 18, 348, 109), box(14, 125, 148, 161), box(978, 84, 1258, 329), box(1069, 14, 1266, 59)]],
  [1920, 1080, 184, [box(21, 21, 351, 125), box(15, 145, 149, 181), box(1621, 87, 1895, 382), box(1708, 15, 1905, 60)]],
  [2560, 1300, 230, [box(24, 24, 354, 132), box(16, 156, 150, 192), box(2184, 90, 2532, 515), box(2347, 16, 2544, 61)]],
]
const sceneAt = ([width, height, inset, covers]: View) => {
  const camera = frame(width, height, inset)
  return { camera, covers, places: placesInView(camera, covers), ground: groundOf(camera) }
}

function play(crew: Crew, ground: Ground, seconds: number, seed: number, watch: (crew: Crew) => void) {
  const random = seeded(seed)
  let now = crew
  for (let i = 0; i < seconds * 20; i++) {
    now = live(now, 0.05, ground, random)
    watch(now)
  }
  return now
}

describe('habits', () => {
  it('knows every driftkin that has a sheet', () => {
    const bosses = new Set(['murkmother', 'slagmaw', 'thalassar', 'tollgrim', 'vanegloria'])
    // A Sleeper only has a face there
    const walks = (sprite: string) => existsSync(`public/creatures/${sprite}/life.png`)
    expect(readdirSync('public/creatures').filter((sprite) => walks(sprite) && !HABITS[sprite] && !bosses.has(sprite))).toEqual([])
  })

  it('gives everyone a quirk and an answer to petting, in few words', () => {
    for (const { quirk, pet: petted } of Object.values(HABITS)) for (const words of [quirk.says, petted.says]) {
      expect(words.length).toBeGreaterThan(5)
      expect(words.length).toBeLessThan(42)
    }
  })
})

describe('temperament', () => {
  it('bends a habit without losing the favourite place', () => {
    const [even, fleet, sly] = ['even', 'fleet', 'sly'].map((temper) => habitOf('brinepup', temper))
    expect(fleet!.pep).toBeGreaterThan(even!.pep)
    expect(sly).toMatchObject({ company: 'none', likes: ['pool', 'shade', 'plank', 'fire'] })
  })

  it('leaves families alone it does not know', () => expect(habitOf('bogre', 'odd')).toEqual(HABITS.bogre))
})

describe('a team on the quay', () => {
  it.each(VIEWS)('finds room for three at %i by %i', (...view) => {
    const { places } = sceneAt(view)
    for (const team of TEAMS) for (let seed = 1; seed < 12; seed++) expect(gather(team.map((sprite) => member(sprite)), places, 13, seeded(seed)).kin).toHaveLength(3)
  })

  it.each(VIEWS)('leaves room for the face of Perrin at %i by %i', (...view) => {
    const { camera, covers } = sceneAt(view)
    expect(isCovered(camera, { ...camera.layout.perrin!, z: 0 }, covers)).toBe(false)
  })

  it.each(VIEWS)('reaches every place on foot at %i by %i', (...view) => {
    const { places, ground } = sceneAt(view)
    for (const { id, step } of places) expect(blocked(ground, ...step), id).toBe(false)
  })

  it.each(VIEWS)('never shares a place or hides a face at %i by %i', (...view) => {
    const { places, ground } = sceneAt(view)
    const crew = gather(TEAMS[2]!.map((sprite) => member(sprite)), places, 13, seeded(5))
    play(crew, ground, 120, 9, ({ kin }) => {
      const taken = kin.flatMap(({ place }) => places.filter(({ id }) => id === place))
      taken.forEach((a, i) => taken.slice(i + 1).forEach((b) => expect(clash(a, b)).toBe(false)))
    })
  })

  it.each(VIEWS)('keeps walking about, and seldom in front of a face, at %i by %i', (...view) => {
    const { places, ground } = sceneAt(view)
    const count = { all: 0, walks: 0, hidden: 0 }
    play(gather(TEAMS[0]!.map((sprite) => member(sprite)), places, 13, seeded(7)), ground, 600, 11, ({ kin }) => {
      count.all++
      if (kin.some(({ act }) => act === 'walk')) count.walks++
      if (kin.some((a, i) => kin.slice(i + 1).some((b) => Math.abs(a.x - b.x) < 30 && Math.abs(a.y - a.z - b.y + b.z) < 34))) count.hidden++
    })
    expect(count.walks / count.all).toBeGreaterThan(0.15)
    expect(count.hidden / count.all).toBeLessThan(0.03)
  })

  it.each(VIEWS)('never settles with a face on somebody else, or half out of the picture, at %i by %i', (...view) => {
    const { places, ground, camera } = sceneAt(view)
    for (const [i, team] of TEAMS.entries()) play(gather(team.map((sprite) => member(sprite)), places, 13, seeded(i)), ground, 300, i + 20, ({ kin }) => {
      const settled = kin.filter(({ act, leap, mate, place }) => place && !leap && !mate && act !== 'walk' && act !== 'petted')
      settled.forEach((a, n) => {
        expect(Math.min(a.x - camera.left, camera.left + camera.width - a.x)).toBeGreaterThan(32)
        settled.slice(n + 1).forEach((b) => expect(Math.abs(a.x - b.x) >= 56 || Math.abs(a.y - a.z - b.y + b.z) >= 65).toBe(true))
      })
    })
  })

  it('likes to sit in front, on the log and the stone', () => {
    const { places, ground } = sceneAt(VIEWS[4]!)
    const count = { all: 0, front: 0 }
    for (const [i, team] of TEAMS.entries()) play(gather(team.map((sprite) => member(sprite)), places, 13, seeded(i)), ground, 600, i, ({ kin }) => {
      count.all++
      if (kin.some(({ place, act }) => act !== 'walk' && (place === 'log' || place === 'stone'))) count.front++
    })
    expect(count.front / count.all).toBeGreaterThan(0.5)
  })

  it('says hello one after another, and one is busy first', () => {
    const { places, ground } = sceneAt(VIEWS[4]!)
    const [hello, crew] = [new Map<string, number>(), gather(TEAMS[0]!.map((sprite) => member(sprite)), places, 13, seeded(3))]
    expect(crew.kin.filter(({ act }) => act !== 'greet')).toHaveLength(1)
    play(crew, ground, 8, 3, ({ kin, time }) => kin.forEach(({ id, act, age }) => act === 'greet' && age > 0 && !hello.has(id) && hello.set(id, time)))
    const times = [...hello.values()].sort((a, b) => a - b)
    expect(times).toHaveLength(3)
    expect(Math.min(times[1]! - times[0]!, times[2]! - times[1]!)).toBeGreaterThan(1)
  })

  it('stays on the quay, moves about and does many things', () => {
    const { places, ground } = sceneAt(VIEWS[4]!)
    const [acts, spots] = [new Set<string>(), new Set<string | null>()]
    play(gather(TEAMS[0]!.map((sprite) => member(sprite)), places, 13, seeded(2)), ground, 400, 3, ({ kin }) => {
      for (const { act, place, x, y } of kin) {
        acts.add(act)
        spots.add(place)
        expect(x).toBeGreaterThan(ground.left - 5)
        expect(x).toBeLessThan(ground.right + 5)
        expect(y).toBeGreaterThan(FLOOR.back)
        expect(y).toBeLessThan(FLOOR.front + 1)
      }
    })
    expect(acts.size).toBeGreaterThan(9)
    expect(spots.size).toBeGreaterThan(7)
  })

  it('plays the same day for the same seed', () => {
    const { places, ground } = sceneAt(VIEWS[4]!)
    const day = () => play(gather(TEAMS[1]!.map((sprite) => member(sprite)), places, 20, seeded(4)), ground, 60, 8, () => undefined).kin.map(({ x, y, act }) => ({ x, y, act }))
    expect(day()).toEqual(day())
  })
})

describe('minds', () => {
  const { places, ground } = sceneAt(VIEWS[4]!)

  it('likes its favourite places best', () => {
    const [random, count] = [seeded(6), { pool: 0, all: 0 }]
    const crew = gather([member('brinepup')], places, 13, random)
    for (let i = 0; i < 300; i++) {
      count.all++
      if (pickPlace({ ...crew, kin: [{ ...crew.kin[0]!, place: null }] }, { ...crew.kin[0]!, place: null }, random)?.kind === 'pool') count.pool++
    }
    expect(count.pool / count.all).toBeGreaterThan(0.2)
  })

  it('keeps heavy ones off the crates', () => {
    const crew = gather([member('dolmenace')], places, 13, seeded(1))
    const kin = { ...crew.kin[0]!, place: null }
    expect(freePlaces({ ...crew, kin: [kin] }, kin).length).toBeGreaterThan(5)
    for (let seed = 0; seed < 80; seed++) expect(['top', 'kettle']).not.toContain(pickPlace({ ...crew, kin: [kin] }, kin, seeded(seed))?.kind)
  })

  it('answers petting in its own way and goes on', () => {
    const crew = pet(gather([member('sporrow')], places, 13, seeded(1)), 'sporrow', seeded(1))
    expect(doing(crew, crew.kin[0]!)).toBe('Too enormous for this')
    expect(play(crew, ground, 4, 1, () => undefined).kin[0]!.act).not.toBe('petted')
  })

  it('stops for the pointer and looks at it', () => {
    const crew = gather([member('brinepup')], places, 13, seeded(1))
    const walking = { ...crew, kin: [{ ...crew.kin[0]!, act: 'walk' as const, path: [[400, 300]] as const }] }
    expect(attend(walking, 'brinepup', seeded(1)).kin[0]!.act).toBe('look')
    const sitting = calm(crew)
    const { x, y } = sitting.kin[0]!
    expect(notice(sitting, x - 60, y - 40).kin[0]!.side).toBe(-1)
    expect(notice(sitting, x + 60, y - 40).kin[0]!.side).toBe(1)
  })
})

describe('walking', () => {
  const ground: Ground = { left: 0, right: 400, back: 0, front: 100, solids: [{ x: 200, y: 50, halfX: 40, halfY: 12 }] }

  it('goes straight where nothing stands', () => {
    expect(route(ground, [20, 20], [120, 20])).toEqual([[120, 20]])
  })

  it('goes around what stands in the way', () => {
    const path = route(ground, [100, 50], [300, 50])!
    expect(path.length).toBeGreaterThan(1)
    expect(path.at(-1)).toEqual([300, 50])
    for (const [x, y] of path) expect(blocked(ground, x, y)).toBe(false)
  })
})
