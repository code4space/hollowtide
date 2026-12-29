import type {
  AffinityRank, BondGiftKind, BossMark, CareAct, CommandId, ConditionId, Element, FactIcon, Feature, Keepsake, MasteryRank, MoodId, NatureId, NodeKind, Origin, PlaceId, ProgramId, QuirkId, ReactionId, Resource, Role, Stance, StatusKind, StrategyId, SummonId, TideId, UnitView, VowId, WeatherId,
} from '@hollowtide/contracts'
import { CHARMS, isKeepsake, isTreat } from './game'

// Every picture is built by art/ into public/
const file = (path: string) => `/${path}.png`

export const portraitOf = (sprite: string) => file(`creatures/${sprite}/portrait`)
export const iconOf = (sprite: string) => file(`creatures/${sprite}/icon`)
export const sheetOf = (sprite: string) => file(`creatures/${sprite}/sheet`)
// A Sleeper has no sheet, only one small picture of all of it
export const figureOf = (sprite: string) => file(`creatures/${sprite}/figure`)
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
export const quirkIcon = (id: QuirkId) => file(`icons/quirk/${id}`)
export const commandIcon = (id: CommandId) => file(`icons/command/${id}`)
export const captainIcon = (name: 'horn') => file(`icons/captain/${name}`)
export const summonIcon = (id: SummonId) => file(`icons/summon/${id}`)
export const factIcon = (icon: FactIcon) => file(`icons/fact/${icon}`)
export const nodeIcon = (kind: NodeKind) => file(`icons/node/${kind}`)
export const statIcon = (stat: 'hp' | 'atk' | 'def' | 'spd' | 'power' | 'star') => file(`icons/stat/${stat}`)
type EffectName = Exclude<keyof UnitView['effects'], 'coveredBy' | 'nextHit' | 'chain'>
export type SleeperSign = BossMark['icon'] | 'wave' | 'clock' | 'breath'
export const sleeperIcon = (sign: SleeperSign) => file(`icons/sleeper/${sign}`)
export const conditionIcon = (id: ConditionId | StatusKind | EffectName | 'covered') => file(`icons/condition/${id}`)
export const menuIcon = (name: string) => file(`icons/menu/${name}`)
export const uiIcon = (name: string) => file(`icons/ui/${name}`)

export const careIcon = (act: CareAct) => file(`icons/care/${act}`)
export const natureIcon = (nature: NatureId) => file(`icons/nature/${nature}`)
export const moodIcon = (mood: MoodId) => file(`icons/mood/${mood}`)
export const rankIcon = (rank: AffinityRank) => file(`icons/rank/${rank}`)
export const tideIcon = (id: TideId) => file(`icons/tide/${id}`)
// Shields with a paw, never the hearts of a rank
export const masteryIcon = (rank: MasteryRank) => file(`icons/mastery/${rank}`)
export const originIcon = (origin: Origin) => file(`icons/origin/${origin}`)
export const vowIcon = (id: VowId) => file(`icons/vow/${id}`)
export const programIcon = (id: ProgramId) => file(`icons/program/${id}`)
export const strategyIcon = (id: StrategyId) => file(`icons/strategy/${id}`)
// Mate is the first mate itself, for a button or a name
export const stanceIcon = (id: Stance | 'mate') => file(`icons/stance/${id}`)
// Touch and mastery are for ability ranks 3 and 5, the others for stars 3 to 5
export type Rung = 'touch' | 'mastery' | 'steady' | 'practised' | 'radiant'
export const rungIcon = (id: Rung) => file(`icons/rung/${id}`)
export type Zone = 'perfect' | 'good' | 'wait'
export const zoneIcon = (zone: Zone) => file(`icons/zone/${zone}`)
export const bondIcon = (kind: BondGiftKind) => (kind === 'talk' ? careIcon('talk') : file(`icons/bond/${kind}`))

const ON_THE_MENU: readonly Feature[] = ['adventure', 'encounter', 'collection', 'almanac', 'journal', 'arena', 'tower', 'duels']
export function featureIcon(feature: Feature) {
  if (feature === 'highStakes') return uiIcon('skull')
  return ON_THE_MENU.includes(feature) ? menuIcon(feature) : file(`icons/feature/${feature}`)
}

export type Place = 'adventure' | 'arena' | 'duels' | 'tower' | 'deep' | 'encounter' | 'collection' | 'almanac' | 'journal' | 'mill'
// 32 pixel portholes, drawn at the size of --u
export const emblemOf = (place: Place, lit = false) => file(`icons/emblem/${place}${lit ? '-lit' : ''}`)
// Four poses side by side, the first is the still one
export const emblemLife = (place: Place, lit = false) => file(`icons/emblem/${place}-life${lit ? '-lit' : ''}`)
export const emblemPart = (part: 'lid' | 'beacon') => file(`icons/emblem/${part}`)
export const weatherIcon = (id: WeatherId) => file(`icons/weather/${id}`)
export const reactionIcon = (id: ReactionId) => file(`icons/reaction/${id}`)
// 24 pixels, or 48 as a treasure
export const keepsakeIcon = (id: Keepsake, large = false) => file(`icons/keepsake/${id}${large ? '-large' : ''}`)
// Echoes are no resource, they belong to a family
export const treasureIcon = (id: 'amber' | 'echoes', large = false) => file(`icons/resource/${id}${large ? '-large' : ''}`)
export const placeIcon = (id: PlaceId, large = false) => file(`icons/place/${id}${large ? '-large' : ''}`)
export const uiArt = (name: string) => file(`ui/${name}`)

// Still lifes of 80 by 56 pixels for empty and broken screens
export type PictureName = 'bottle' | 'lamp' | 'nest' | 'crate'
export const pictureOf = (name: PictureName) => file(`icons/picture/${name}`)
