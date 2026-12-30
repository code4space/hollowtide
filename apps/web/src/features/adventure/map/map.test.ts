import { describe, expect, it } from 'vitest'
import type { ExpeditionView } from '@hollowtide/contracts'
import { node } from '../testNodes'
import { centreOn, islandSpan } from './camera'
import { place, trailsOf, WORLD } from './geometry'
import { FERRY, standAt, wayBetween } from './pier'
import { trailState } from './trailState'

const nodes = [node('a', { x: 4, y: 30, exits: ['b', 'gone'], bridges: [{ to: 'b', wind: 'east' }] }), node('b', { x: 40, y: 12, exits: ['a', 'c'] }), node('c', { x: 90, y: 50 })]
const at = (patch: Partial<ExpeditionView>): ExpeditionView => ({
  id: 'x', islandId: 'isle', nodeId: 'b', moves: [], choices: [], inBattle: false, team: [], wind: null, blocked: [], gauge: null, knack: null, ...patch,
})

describe('map geometry', () => {
  it('keeps every place on the painted ground', () => {
    for (const corner of [{ x: 0, y: 0 }, { x: 96, y: 60 }]) {
      const { x, y } = place(corner)
      expect(x).toBeGreaterThan(0)
      expect(x).toBeLessThan(WORLD.width)
      expect(y).toBeGreaterThan(0)
      expect(y).toBeLessThan(WORLD.height)
    }
  })
  it('draws each trail once, only to places the server sent, and marks wind bridges', () => {
    expect(trailsOf(nodes).map(({ id, wind }) => [id, wind])).toEqual([['a-b', 'east'], ['b-c', null]])
  })
})

describe('trail state', () => {
  const [bridge, path] = trailsOf(nodes)
  it('follows what the server allows', () => {
    expect(trailState(path!, null)).toBe('plain')
    expect(trailState(path!, at({ moves: ['c'] }))).toBe('open')
    expect(trailState(path!, at({ blocked: [{ nodeId: 'c', reason: 'Shut' }] }))).toBe('shut')
    expect(trailState({ ...path!, walked: true }, at({}))).toBe('walked')
  })
  it('shuts a bridge in the wrong wind', () => {
    expect(trailState(bridge!, at({ wind: 'west', moves: ['a'] }))).toBe('shut')
    expect(trailState(bridge!, at({ wind: 'east', moves: ['a'] }))).toBe('open')
  })
})

describe('walking', () => {
  it('starts on the ferry beside the first place', () => {
    expect(standAt(nodes, FERRY)!.x).toBeLessThan(place(nodes[0]!).x)
    expect(standAt([], FERRY)).toBeNull()
    expect(wayBetween(nodes, FERRY, 'a')!.at(-1)).toEqual(place(nodes[0]!))
  })
  it('walks the same line in both directions and nowhere for unknown places', () => {
    const forth = wayBetween(nodes, 'a', 'b')!
    expect(wayBetween(nodes, 'b', 'a')).toEqual([...forth].reverse())
    expect(wayBetween(nodes, 'a', 'gone')).toBeNull()
    expect(wayBetween(nodes, 'a', 'a')).toBeNull()
  })
})

describe('camera', () => {
  it('rests on the island when it fits and follows when it does not', () => {
    expect(centreOn(10, { from: 0, to: 100 }, 120)).toBe(50)
    expect(centreOn(10, { from: 0, to: 100 }, 40)).toBe(20)
    expect(centreOn(55, { from: 0, to: 100 }, 40)).toBe(55)
    expect(centreOn(95, { from: 0, to: 100 }, 40)).toBe(80)
  })
  it('makes room for the ferry', () => {
    expect(islandSpan(nodes, true).x.from).toBeLessThan(islandSpan(nodes).x.from)
  })
})
