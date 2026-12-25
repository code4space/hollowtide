import type { ConditionId, Element, ItemId, Keepsake, NodeKind, ReactionId, Resource, Role, StatusKind, UnitView, WeatherId } from '@hollowtide/contracts'
import { CHARMS, isKeepsake, isTreat } from './game'

// Every picture is built by art/ into public/
const file = (path: string) => `/${path}.png`

export const portraitOf = (sprite: string) => file(`creatures/${sprite}/portrait`)
export const iconOf = (sprite: string) => file(`creatures/${sprite}/icon`)
export const sheetOf = (sprite: string) => file(`creatures/${sprite}/sheet`)
export const personOf = (id: string) => file(`people/${id}`)
export const sceneOf = (name: string) => file(`scenes/${name}`)
export const spireArt = (name: string) => file(`spire/${name}`)

function folderOf(resource: Resource) {
  if (isKeepsake(resource)) return 'keepsake'
  if (isTreat(resource)) return 'treat'
  return CHARMS.some((charm) => charm === resource) ? 'charm' : 'resource'
}
export const resourceIcon = (resource: Resource) => file(`icons/${folderOf(resource)}/${resource}`)
export const elementIcon = (element: Element) => file(`icons/element/${element}`)
export const roleIcon = (role: Role) => file(`icons/role/${role.toLowerCase()}`)
export const itemIcon = (item: ItemId) => file(`icons/item/${item}`)
export const nodeIcon = (kind: NodeKind) => file(`icons/node/${kind}`)
export const statIcon = (stat: 'hp' | 'atk' | 'def' | 'spd' | 'power' | 'star') => file(`icons/stat/${stat}`)
type EffectName = Exclude<keyof UnitView['effects'], 'coveredBy' | 'nextHit'>
export const conditionIcon = (id: ConditionId | StatusKind | EffectName | 'covered') => file(`icons/condition/${id}`)
export const menuIcon = (name: string) => file(`icons/menu/${name}`)
export const uiIcon = (name: string) => file(`icons/ui/${name}`)

export type Place = 'adventure' | 'arena' | 'duels' | 'tower' | 'encounter' | 'collection' | 'almanac' | 'journal'
// 32 pixel portholes, drawn at the size of --u
export const emblemOf = (place: Place, lit = false) => file(`icons/emblem/${place}${lit ? '-lit' : ''}`)
export const weatherIcon = (id: WeatherId) => file(`icons/weather/${id}`)
export const reactionIcon = (id: ReactionId) => file(`icons/reaction/${id}`)
// 24 pixels, or 48 as a treasure
export const keepsakeIcon = (id: Keepsake, large = false) => file(`icons/keepsake/${id}${large ? '-large' : ''}`)
export const uiArt = (name: string) => file(`ui/${name}`)

// Still lifes of 80 by 56 pixels for empty and broken screens
export type PictureName = 'bottle' | 'lamp' | 'nest' | 'crate'
export const pictureOf = (name: PictureName) => file(`icons/picture/${name}`)
