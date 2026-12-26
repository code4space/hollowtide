import { describe, expect, it } from 'vitest'
import type { BattleView, UnitView } from '@hollowtide/contracts'
import { dive, viewOf } from '../../../../../tools/deep/fight'
import type { Box } from '../../stage/layout'
import { foesOf } from '../figure'
import { bossLayout, isBeside } from '../layout'
import { SHOWS } from '../registry'
import type { SleeperShow } from '../types'
import { HARROW } from './fight'

// The room between turn strip and deck
const ROOMS = [[1440, 640], [1920, 780], [768, 640], [375, 470], [812, 210]] as const
const FINGER = 44
const STEP = 4
const holds = ({ x, y, w, h }: Box, px: number, py: number) => px >= x && px < x + w && py >= y && py < y + h
// Square pixels a finger can reach, with everything before it taken away
function free({ x, y, w, h }: Box, before: Box[], width: number, height: number) {
  let area = 0
  for (let px = Math.max(0, x); px < Math.min(width, x + w); px += STEP)
    for (let py = Math.max(0, y); py < Math.min(height, y + h); py += STEP) if (!before.some((box) => holds(box, px, py))) area += STEP ** 2
  return area
}

const battle = viewOf(dive(HARROW).state)
const show = SHOWS.harrowhull!
const ours = battle.units.filter(({ side }) => side === 0)

describe.each(ROOMS)('on a stage of %i by %i', (width, height) => {
  const places = bossLayout(show, battle, width, height)
  const bodyOf = ({ id }: UnitView) => places[id]!.body

  // The team stands before the arms, the arms before the lead
  it('leaves enough of everybody to press', () => {
    const [lead, ...arms] = foesOf(battle)
    const front = [...ours, ...arms.reverse(), lead!]
    front.forEach((unit, i) => expect(free(bodyOf(unit), front.slice(0, i).map(bodyOf), width, height), unit.name).toBeGreaterThan(FINGER ** 2))
  })

  it('makes the Sleeper far larger than anybody else', () => {
    const [lead] = foesOf(battle)
    const areaOf = (unit: UnitView) => bodyOf(unit).w * bodyOf(unit).h
    expect(areaOf(lead!)).toBeGreaterThan(3 * Math.max(...ours.map(areaOf)))
  })

  it('stands beside the team where there is room, and above it where not', () => {
    const [lead] = foesOf(battle)
    const middle = (unit: UnitView) => { const { x, y, w, h } = bodyOf(unit); return { x: x + w / 2, y: y + h / 2 } }
    for (const mate of ours) {
      if (isBeside({ width, height })) expect(middle(lead!).x).toBeGreaterThan(middle(mate).x)
      else expect(middle(lead!).y).toBeLessThan(middle(mate).y)
    }
  })
})

describe('other figures', () => {
  const standing = (at: SleeperShow['figures'][number]['at']): SleeperShow => ({ ...show, figures: [show.figures[0]!, { kind: 'standin', at }] })
  const withPart = (part: Partial<UnitView>): BattleView => ({ ...battle, units: [...ours, foesOf(battle)[0]!, { ...foesOf(battle)[1]!, sprite: 'buccanotter', ...part }] })

  it('puts a bubble right around the one it was blown for', () => {
    const [, friend] = ours
    const fight = withPart({ id: 'bubble' })
    const places = bossLayout(standing(() => ({ around: friend!.id })), fight, 1440, 640)
    const middle = (id: string) => places[id]!.body.x + places[id]!.body.w / 2
    expect(Math.abs(middle('bubble') - middle(friend!.id))).toBeLessThan(2)
  })

  it('draws a borrowed dream in the size of the Familiar it looks like', () => {
    const places = bossLayout(standing(() => [120, 0]), withPart({ id: 'dream' }), 1440, 640)
    const { h } = places.dream!.body
    expect(h).toBeGreaterThan(40)
    expect(h).toBeLessThan(places[foesOf(battle)[0]!.id]!.body.h)
  })
})
