// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { CREATURES } from '../../art/creatures/index'
import { mannerOf } from '../../art/kit/living'
import { habitOf, HABITS } from '../features/hub/crew/habits'
import { Familiar } from './Familiar'
import { CELL, LIFE_COLUMNS, SHEET_COLUMNS } from './frames'
import { gaitOf } from './gait'
import { shelfState } from './sheets'
import { tickerState } from './ticker'

const sizeOf = (file: string) => {
  const png = readFileSync(path.join('public/creatures', file))
  return [png.readUInt32BE(16), png.readUInt32BE(20)]
}

describe('the sheets', () => {
  it('are there for every creature, in one size', () => {
    expect(CREATURES.map(({ id }) => id)).toEqual(expect.arrayContaining(Object.keys(HABITS)))
    for (const { id } of CREATURES) {
      expect(sizeOf(`${id}/sheet.png`), id).toEqual([SHEET_COLUMNS * CELL, CELL * 2])
      expect(sizeOf(`${id}/life.png`), id).toEqual([LIFE_COLUMNS * CELL, CELL * 2])
    }
  })

  // Feet that hop have to be drawn hopping
  it('are drawn for the gait the creature walks with', () => {
    const DRAWN = { hop: ['hop', 'drift'], trot: ['step'], heavy: ['step', 'drift'], glide: ['drift'] }
    // The sculpture moves these legs, not the kit
    const OWN_LEGS = ['threadle', 'loominous', 'hollowulf', 'insomnolotl', 'reelectric']
    for (const creature of CREATURES.filter(({ id }) => !OWN_LEGS.includes(id))) expect(DRAWN[gaitOf(creature.id, habitOf(creature.id).gait)], creature.id).toContain(mannerOf(creature).gait)
  })
})

describe('a familiar on the page', () => {
  afterEach(cleanup)

  it('stops the clock when nobody is left', () => {
    const { unmount } = render(<><Familiar form="brinepup" /><Familiar form="brinepup" seed="other" /></>)
    expect(tickerState()).toEqual({ members: 2, running: true })
    unmount()
    expect(tickerState()).toEqual({ members: 0, running: false })
  })

  it('leaves nothing behind after thirty visits', () => {
    for (let i = 0; i < 30; i++) {
      const { unmount, rerender } = render(<Familiar form={i % 2 ? 'quarrat' : 'sporrow'} seed={String(i)} nature="shy" />)
      rerender(<Familiar form="kitelet" seed={String(i)} nature="curious" react={{ kind: 'loved', key: i }} />)
      unmount()
    }
    expect(tickerState()).toEqual({ members: 0, running: false })
    expect(shelfState().used).toBe(0)
  })
})
