import { describe, expect, it } from 'vitest'
import { lineupReducer, type LineupEvent, type LineupState } from './lineupState'

const start = (team: string[]): LineupState => ({ team, open: null, incoming: null })
const play = (state: LineupState, ...events: LineupEvent[]) => events.reduce(lineupReducer, state)

describe('lineupReducer', () => {
  it('fills free places and takes a member out again', () => {
    expect(play(start(['a']), { type: 'tile', id: 'b' }).team).toEqual(['a', 'b'])
    expect(play(start(['a', 'b']), { type: 'tile', id: 'a' }).team).toEqual(['b'])
    expect(play(start(['a', 'b']), { type: 'remove', id: 'b' }).team).toEqual(['a'])
  })

  it('swaps from the place to the newcomer', () => {
    expect(play(start(['a', 'b', 'c']), { type: 'berth', index: 1 }, { type: 'tile', id: 'd' })).toEqual(start(['a', 'd', 'c']))
  })

  it('trades with a member while a place is open, and leaves the asked one where it is', () => {
    expect(play(start(['a', 'b', 'c']), { type: 'berth', index: 1 }, { type: 'tile', id: 'a' }).team).toEqual(['b', 'a', 'c'])
    expect(play(start(['a', 'b', 'c']), { type: 'berth', index: 1 }, { type: 'tile', id: 'b' })).toEqual(start(['a', 'b', 'c']))
  })

  it('swaps from the newcomer to the place once the team is full', () => {
    const asking = play(start(['a', 'b', 'c']), { type: 'tile', id: 'd' })
    expect(asking).toMatchObject({ team: ['a', 'b', 'c'], incoming: 'd' })
    expect(play(asking, { type: 'berth', index: 2 })).toEqual(start(['a', 'b', 'd']))
    expect(play(asking, { type: 'tile', id: 'd' }).incoming).toBeNull()
  })

  it('lets a twin give way, for a team never holds two alike', () => {
    expect(play(start(['a', 'b']), { type: 'tile', id: 'x', twin: 'a' }).team).toEqual(['x', 'b'])
    expect(play(start(['a', 'b', 'c']), { type: 'tile', id: 'x', twin: 'c' }).team).toEqual(['a', 'b', 'x'])
    expect(play(start(['a', 'b', 'c']), { type: 'berth', index: 1 }, { type: 'tile', id: 'x', twin: 'a' }).team).toEqual(['b', 'x', 'c'])
  })

  it('takes what is dropped on a place', () => {
    expect(play(start(['a', 'b', 'c']), { type: 'drop', id: 'd', index: 0 }).team).toEqual(['d', 'b', 'c'])
    expect(play(start(['a', 'b', 'c']), { type: 'drop', id: 'c', index: 0 }).team).toEqual(['c', 'b', 'a'])
    expect(play(start(['a']), { type: 'drop', id: 'd', index: 2 }).team).toEqual(['a', 'd'])
    expect(play(start(['a', 'b']), { type: 'drop', id: 'a', index: 2 }).team).toEqual(['a', 'b'])
  })

  it('trades two places and lets go', () => {
    expect(play(start(['a', 'b', 'c']), { type: 'berth', index: 0 }, { type: 'berth', index: 2 }).team).toEqual(['c', 'b', 'a'])
    expect(play(start(['a']), { type: 'berth', index: 0 }, { type: 'berth', index: 0 }).open).toBeNull()
    expect(play(start(['a']), { type: 'berth', index: 0 }, { type: 'cancel' })).toEqual(start(['a']))
  })
})
