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

  it('swaps from the newcomer to the place once the team is full', () => {
    const asking = play(start(['a', 'b', 'c']), { type: 'tile', id: 'd' })
    expect(asking).toMatchObject({ team: ['a', 'b', 'c'], incoming: 'd' })
    expect(play(asking, { type: 'berth', index: 2 })).toEqual(start(['a', 'b', 'd']))
    expect(play(asking, { type: 'tile', id: 'd' }).incoming).toBeNull()
  })

  it('trades two places and lets go', () => {
    expect(play(start(['a', 'b', 'c']), { type: 'berth', index: 0 }, { type: 'berth', index: 2 }).team).toEqual(['c', 'b', 'a'])
    expect(play(start(['a']), { type: 'berth', index: 0 }, { type: 'berth', index: 0 }).open).toBeNull()
    expect(play(start(['a']), { type: 'berth', index: 0 }, { type: 'cancel' })).toEqual(start(['a']))
  })
})
