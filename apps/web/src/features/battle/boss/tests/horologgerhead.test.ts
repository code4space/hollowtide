import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { applyAction } from '../../../../../../api/src/engine/battle'
import { dive, toPhase, twoDown, viewOf, type Dive, type Fight } from '../../../../../tools/deep/fight'
import { buildFrames } from '../../timeline'
import { foesOf, lookOf } from '../figure'
import { HOROLOGGERHEAD } from '../horologgerhead'
import { dialOf, FIRST, GLASS_TONES, handAt, LAST } from '../horologgerhead/dial'
import { SKIES } from '../horologgerhead/scene'
import type { Giant } from '../types'
import { at, sceneWith } from './fight'

const HORO: Dive = { id: 'horologgerhead' }
const lead = HOROLOGGERHEAD.figures[0] as Giant
const lookAt = (state: Fight) => { const battle = viewOf(state); return lookOf(battle, foesOf(battle)[0]!, true) }
const sum = (frames: { duration: number }[]) => frames.reduce((all, { duration }) => all + duration, 0)

// Guards until the clock is about to strike, with two friends down
function rescue() {
  let state = twoDown(dive({ ...HORO, level: 60 }).state)
  for (let i = 0; i < 12; i++) {
    const before = viewOf(state)
    const { state: next, events } = applyAction(state, 0, { type: 'defend' })
    if (events.some(({ t }) => t === 'rewind')) return { before, after: viewOf(next), frames: buildFrames(before, events, viewOf(next)) }
    state = next
  }
  throw new Error('It never strikes')
}

describe('the dial', () => {
  it('shows on its body how many rounds are left, and lifts the hand for the last one', () => {
    let state = at(HORO)
    const seen: string[] = []
    for (let i = 0; i < 12 && viewOf(state).round <= 4; i++) {
      const { hand, raised } = dialOf(lookAt(state))
      seen.push(`${viewOf(state).round}: ${hand}${raised ? ' up' : ''}`)
      for (const unit of state.units) if (unit.side === 0) unit.hp = unit.maxHp
      state = applyAction(state, 0, { type: 'defend' }).state
    }
    expect([...new Set(seen)]).toEqual(['1: 3', '2: 6', '3: 9', '4: 11.5 up'])
  })

  it('lights one number for each stroke in the last phase', () => {
    const look = lookAt(at(HORO, 3))
    const struck = (value: number) => dialOf({ ...look, battle: { ...look.battle, boss: { ...look.battle.boss!, gauge: { ...look.battle.boss!.gauge!, value } } } })
    expect(struck(0)).toMatchObject({ hand: FIRST, lit: 0 })
    expect(struck(6)).toMatchObject({ hand: 9, lit: 6 })
    expect(struck(9)).toMatchObject({ hand: LAST, lit: 9 })
  })

  it('runs backwards to the first hour, and only sleep takes it past twelve', () => {
    const dial = dialOf(lookAt(at(HORO)))
    const way = [0, 200, 400, 700, 1100].map((ms) => handAt({ ...dial, way: 'whirls' }, { ...dial, hand: LAST }, ms))
    expect(way).toEqual([...way].sort((a, b) => b - a))
    expect(((way.at(-1)! % LAST) + LAST) % LAST).toBe(FIRST)
    const asleep = dialOf({ ...lookAt(at(HORO, 3)), asleep: true })
    expect(handAt(asleep, { ...asleep, hand: 9 }, Infinity)).toBe(LAST + FIRST)
  })

  it('is painted into glass of exactly these colours', () => {
    const colours = (sheet: string) => {
      const png = readFileSync(path.resolve(import.meta.dirname, `../../../../../public/sleepers/horologgerhead/${sheet}.png`))
      const start = png.indexOf('PLTE')
      const palette = png.subarray(start + 4, start + 4 + png.readUInt32BE(start - 4))
      return new Set(Array.from({ length: palette.length / 3 }, (_, i) => palette.subarray(i * 3, i * 3 + 3).join()))
    }
    const used = ['calm', 'works', 'late', 'end'].map(colours)
    for (const sheet of used) expect(GLASS_TONES.filter((tone) => sheet.has(tone.join())).length).toBeGreaterThanOrEqual(3)
    for (const tone of GLASS_TONES) expect(used.some((sheet) => sheet.has(tone.join())), tone.join()).toBe(true)
  })
})

describe('turning back', () => {
  it('gives everybody the health back step by step, and lets the fallen stand up', () => {
    const { before, after, frames } = rescue()
    const whirl = frames.filter(({ boss }) => boss?.act === 'whirls')
    const fallen = before.units.filter(({ side, hp }) => side === 0 && hp === 0).map(({ id }) => id)
    expect(fallen).toHaveLength(2)
    for (const id of fallen) {
      const way = whirl.map(({ battle }) => battle.units.find((unit) => unit.id === id)!.hp)
      expect(way[0]).toBe(0)
      expect(way).toEqual([...way].sort((a, b) => a - b))
      expect(way.at(-1)).toBe(after.units.find((unit) => unit.id === id)!.hp)
      expect(way.at(-1)).toBeGreaterThan(0)
    }
    // Seen many times in one fight
    expect(sum(frames.filter(({ boss }) => boss?.act))).toBeLessThanOrEqual(2100)
    expect(frames.findIndex(({ boss }) => boss?.act === 'strikes')).toBeLessThan(frames.indexOf(whirl[0]!))
  })
})

describe('a stopped clock', () => {
  const { frames, to } = sceneWith(at(HORO), 'answered')

  it('stands still, then hangs, with nothing left to warn of', () => {
    const acts = frames.flatMap(({ boss }) => boss?.act ?? [])
    expect(acts.at(0)).toBe('chokes')
    expect(acts).toContain('hangs')
    const from = frames.findIndex(({ boss }) => boss?.act === 'chokes')
    for (const { battle } of frames.slice(from)) expect(battle.boss?.omen ?? null).toBeNull()
    expect(frames.filter(({ sound }) => sound === 'horoChokes')).toHaveLength(1)
  })

  it('jams the works and silences the song until it is wound up', () => {
    expect(lead.rest(lookOf(to, foesOf(to)[0]!, true))).toBe('jam')
    expect(HOROLOGGERHEAD.hushed!(to)).toBe(true)
    expect(HOROLOGGERHEAD.hushed!(viewOf(dive(HORO).state))).toBe(false)
  })
})

describe('the last phase', () => {
  it('counts each move of the team as soon as it is over', () => {
    const state = at(HORO, 3)
    const from = viewOf(state)
    const { state: next, events } = applyAction(state, 0, { type: 'attack', target: foesOf(from)[0]!.id })
    const frames = buildFrames(from, events, viewOf(next))
    const values = frames.map(({ battle }) => battle.boss!.gauge!.value)
    const lands = frames.findIndex(({ action }) => action?.phase === 'impact')
    expect(values[lands - 1]).toBe(from.boss!.gauge!.value)
    const counts = values.findIndex((value) => value === from.boss!.gauge!.value + 1)
    expect(counts).toBeGreaterThanOrEqual(lands)
    expect(frames.findIndex(({ battle }) => battle.activeUnit !== from.activeUnit)).toBeGreaterThan(counts)
    expect(frames[counts]!.sounds?.map(({ name }) => name)).toContain('horoStroke')
  })
})

describe('all weathers', () => {
  it('always has the sky of the round, and the one before it on its way out', () => {
    const battle = viewOf(toPhase(dive(HORO).state, 2))
    for (const [i, id] of SKIES.entries()) {
      const sky = { ...battle, weather: { ...battle.weather, id } } as typeof battle
      const pictures = HOROLOGGERHEAD.scene.layers(2, sky).map(({ picture }) => picture)
      expect(pictures.slice(0, 2)).toEqual([id, SKIES[(i + SKIES.length - 1) % SKIES.length]])
      expect(existsSync(path.resolve(import.meta.dirname, `../../../../../public/sleepers/horologgerhead/${id}.png`))).toBe(true)
    }
  })
})
