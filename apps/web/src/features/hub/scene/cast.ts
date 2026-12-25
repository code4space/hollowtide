import type { Place } from '../crew/places'
import type { Atlas } from './atlas'
import type { Camera } from './camera'
import type { Ctx } from './canvas'
import { drawKin, drawShadow } from './crewView'
import type { Fire } from './fire'
import { drawPerrin } from './flags'
import { warmthAt } from './glow'
import type { KinSheets } from './kinSheets'
import type { Landmark, Prop } from './layouts'
import { css, type Light } from './light'
import type { Shown } from './motion'
import type { Scenery } from './scenery'
import type { Windows } from './town'

// All one frame needs to know
export interface Shot {
  camera: Camera
  light: Light
  kin: readonly Shown[]
  spare: readonly Place[]
  pointed: Landmark | null
  // Perrin steps out rather than lose his head
  host: boolean
  time: number
  tide: boolean
}

interface Hands { atlas: Atlas; sheets: KinSheets; scenery: Scenery; windows: Windows; fire: Fire }

const CAT_SEAT = 312.5
const catAt = (time: number) => (time % 5 > 4.7 ? 'cat-blink' : 'cat')

// Props and crew, back to front
export function drawCast(ctx: Ctx, hands: Hands, shot: Shot) {
  const { light, time, camera: { left, top, layout } } = shot
  const { perrin, cat, fire } = layout
  const shade = css(light.ink.one[3]!)
  const items = layout.props.map((prop) => ({ y: prop.y, draw: () => drawProp(ctx, hands, shot, prop, shade) }))
  items.push({ y: fire.y, draw: () => drawCamp(ctx, hands, shot, shade) })
  if (perrin && shot.host) {
    items.push({ y: perrin.y, draw: () => {
      drawShadow(ctx, perrin.x - left, perrin.y - top, 15, 3, shade, 0.4)
      drawPerrin(ctx, hands.atlas, perrin.x - left, perrin.y - top, time, warmthAt(layout, light, perrin.x, perrin.y))
    } })
  }
  if (cat) items.push({ y: CAT_SEAT, draw: () => hands.atlas.draw(ctx, catAt(time), cat[0] - left, cat[1] - top) })
  for (const kin of shot.kin) items.push({ y: kin.y + 0.1, draw: () => drawKin(ctx, kin, hands.sheets, layout, light, left, top, time) })
  items.sort((a, b) => a.y - b.y).forEach(({ draw }) => draw())
}

function drawProp(ctx: Ctx, { atlas, scenery, windows }: Hands, { light, time, camera: { left, top } }: Shot, prop: Prop, shade: string) {
  const [x, y] = [prop.x - left, prop.y - top]
  if (prop.shade) drawShadow(ctx, x, y + 1, prop.shade[0], prop.shade[1], shade, 0.34)
  scenery.drawProp(ctx, prop, time)
  if (prop.name !== 'house') return
  windows.draw(ctx, 'house', x, y, light, time)
  const [cat] = atlas.marks('house', 'cat')
  if (cat) atlas.draw(ctx, catAt(time), x + cat[0], y + cat[1])
}

function drawCamp(ctx: Ctx, { atlas, fire }: Hands, { light, time, camera: { left, top, layout } }: Shot, shade: string) {
  const [x, y, warm] = [layout.fire.x - left, layout.fire.y - top, light.lamps > 0.5]
  const rattle = Math.sin(time * 13) > 0.7 ? 1 : 0
  drawShadow(ctx, x, y + 1, 32, 6, shade, 0.3)
  atlas.draw(ctx, 'fire-back', x, y, { warm })
  fire.draw(ctx, x, y - 2)
  atlas.draw(ctx, 'kettle', x, y - 22 + rattle, { warm })
  atlas.draw(ctx, 'fire-front', x, y, { warm })
}
