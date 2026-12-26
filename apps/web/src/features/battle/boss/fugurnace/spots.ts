import { foesOf } from '../figure'
import type { PropsOnStage } from '../types'
import { BODY } from './breath'
import SHEETS from './sheets.json'

type Body = 'crust' | 'open' | 'molten'

// Where a spot of its body is on the screen
export function spotOn({ battle, places, scale }: PropsOnStage, pose: string, spot: 'mouth' | 'stack') {
  const lead = foesOf(battle)[0]!
  const { x, feet } = places[lead.id]!
  const { frames, centerX, baseline } = SHEETS[BODY[battle.boss?.phase ?? 1] as Body]
  const [px, py] = (frames as unknown as Record<string, Record<string, [number, number]>>)[pose]![spot]!
  return { left: x + (px - centerX) * scale, top: feet + (py - baseline) * scale }
}
