import type { Canvas } from '../../kit/png.ts'
import type { Sketch } from '../kit/sketch.ts'
import { role, stat } from './badge.ts'
import { bondGift } from './bondGift.ts'
import { care } from './care.ts'
import { charm } from './charm.ts'
import { condition } from './condition.ts'
import { element } from './element.ts'
import { emblem } from './emblem.ts'
import { feature } from './feature.ts'
import { item } from './item.ts'
import { brand } from './logo.ts'
import { menu } from './menu.ts'
import { keepsake } from './keepsake.ts'
import { mood } from './mood.ts'
import { nature } from './nature.ts'
import { node } from './node.ts'
import { rank } from './rank.ts'
import { resource } from './resource.ts'
import { picture } from './picture.ts'
import { reaction } from './reaction.ts'
import { tideEvent } from './tideEvent.ts'
import { treat } from './treat.ts'
import { ui } from './ui.ts'
import { weather } from './weather.ts'

export const SETS: Record<string, Record<string, () => Sketch | Canvas>> = {
  charm, resource, treat, keepsake, element, role, stat, item, condition, weather, reaction, node, menu, emblem, ui, picture, brand,
  care, nature, mood, rank, feature, tide: tideEvent, bond: bondGift,
}

export function render(draw: () => Sketch | Canvas): Canvas {
  const image = draw()
  return 'tidy' in image ? image.tidy().outline().toCanvas() : image
}
