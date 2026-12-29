import type { Canvas } from '../../kit/png.ts'
import type { Sketch } from '../kit/sketch.ts'
import { role, stat } from './badge.ts'
import { bondGift } from './bondGift.ts'
import { care } from './care.ts'
import { charm } from './charm.ts'
import { captain, command } from './command.ts'
import { condition } from './condition.ts'
import { element } from './element.ts'
import { emblem } from './emblem.ts'
import { fact } from './fact.ts'
import { feature } from './feature.ts'
import { brand } from './logo.ts'
import { menu } from './menu.ts'
import { keepsake } from './keepsake.ts'
import { mastery } from './mastery.ts'
import { mood } from './mood.ts'
import { nature } from './nature.ts'
import { node } from './node.ts'
import { origin } from './origin.ts'
import { place } from './place.ts'
import { program } from './program.ts'
import { quirk } from './quirk.ts'
import { rank } from './rank.ts'
import { resource } from './resource.ts'
import { picture } from './picture.ts'
import { reaction } from './reaction.ts'
import { rung } from './rung.ts'
import { sleeper } from './sleeper.ts'
import { stance } from './stance.ts'
import { strategy } from './strategy.ts'
import { summon } from './summon.ts'
import { tideEvent } from './tideEvent.ts'
import { treat } from './treat.ts'
import { ui } from './ui.ts'
import { vow } from './vow.ts'
import { weather } from './weather.ts'
import { zone } from './zone.ts'

export const SETS: Record<string, Record<string, () => Sketch | Canvas>> = {
  charm, resource, treat, keepsake, element, role, stat, command, captain, summon, fact, condition, quirk, weather, reaction, node, menu, emblem, ui, picture, brand,
  care, nature, mood, rank, feature, sleeper, tide: tideEvent, bond: bondGift,
  place, program, strategy, stance, mastery, origin, vow, rung, zone,
}

export function render(draw: () => Sketch | Canvas): Canvas {
  const image = draw()
  return 'tidy' in image ? image.tidy().outline().toCanvas() : image
}
