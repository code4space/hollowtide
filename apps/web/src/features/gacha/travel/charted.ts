import type { PlaceId } from '@hollowtide/contracts'
import type { Spot } from '../../../stage/canvas'
import { placeIcon } from '../../../lib/art'

// Three names side by side have no room for three articles
export const shortName = (name: string) => name.replace(/^The /, '')

// Where each hollow lies on the chart, in percent
export const SPOTS: Record<PlaceId, Spot> = { glade: [16, 66], stair: [50, 36], orrery: [83, 60] }
interface Drawing { drawn: string; pencil: string; size: Spot }
const isle = (name: string): Drawing => ({ drawn: `/chart/isle-${name}.png`, pencil: `/chart/isle-${name}-pencil.png`, size: [112, 92] })
export const DRAWINGS: Record<PlaceId, Drawing> = {
  glade: { drawn: placeIcon('glade', true), pencil: placeIcon('glade', true), size: [48, 48] },
  stair: isle('lanternmire'),
  orrery: isle('vane'),
}
