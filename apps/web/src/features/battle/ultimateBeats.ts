import type { BattleEvent, BattleView } from '@hollowtide/contracts'
import { ultimateBeats as scoreOf } from '../../audio/AudioManager'
import { cueOf } from './cue'
import type { Action, Beat, CameraShot } from './frame'
import type { Aim, Shot } from './fx/show/scene'
import { sceneOf } from './fx/show/scenes'

const CALL: Shot = { on: 'caster', zoom: 1.45 }
const DARK = 0.55

function lookAt(battle: BattleView, action: Action, aim: Aim): string[] {
  const side = battle.units.find(({ id }) => id === action.unit)?.side
  const standing = battle.units.filter(({ hp }) => hp > 0)
  if (aim === 'caster') return [action.unit]
  if (aim === 'target') return action.targets.slice(0, 1)
  return standing.filter((unit) => aim === 'all' || (unit.side === side) === (aim === 'team')).map(({ id }) => id)
}
const isFriendly = (battle: BattleView, { unit, targets }: Action) => {
  const sideOf = (id: string) => battle.units.find((one) => one.id === id)?.side
  return targets.every((id) => sideOf(id) === sideOf(unit))
}

const ENDS = ['move', 'turn', 'round', 'end', 'boss']
const WORDS = ['condition', 'status', 'trait', 'cured', 'conditionEnd', 'effect']
export const isBlow = (event: BattleEvent) => (event.t === 'damage' && event.source === 'hit') || event.t === 'miss'
export const isWord = ({ t }: BattleEvent) => WORDS.includes(t)
const SILENT = ['momentum', 'guard', 'cured', 'conditionEnd']

// How long each word before the first blow may take, so that the blow keeps its beat
export function leadIn({ skillId, style }: Action, later: BattleEvent[]): Map<BattleEvent, number> {
  const lead = style === 'ultimate' ? sceneOf(skillId ?? '').lead : undefined
  const first = later.findIndex((event) => isBlow(event) || ENDS.includes(event.t))
  if (!lead || first < 0 || !isBlow(later[first]!)) return new Map()
  const words = later.slice(0, first)
  const spoken = words.filter(({ t }) => !SILENT.includes(t)).length
  return new Map(words.map((event) => [event, SILENT.includes(event.t) ? 0 : lead / spoken]))
}

// Called, then let go
export function ultimateBeats(battle: BattleView, action: Action, message: string, later: BattleEvent[] = []): Beat[] {
  const staged = sceneOf(action.skillId ?? '')
  const lead = staged.lead ?? 0
  const spoken = [...leadIn(action, later).values()].some((ms) => ms > 0)
  const shot = ({ on, zoom }: Shot, ms: number): CameraShot => ({ on: lookAt(battle, action, on), zoom, ms })
  const reach: Shot = isFriendly(battle, action) ? { on: 'team', zoom: 1.2 } : { on: action.targets.length > 1 ? 'foes' : 'target', zoom: 1.25 }
  const dark = staged.dark ?? DARK
  const score = { id: action.skillId ?? '', by: action.unit, blowAt: staged.rise + staged.strike + lead + (staged.shot ?? 0) }
  return [
    { message, action, score, cutIn: true, cinema: dark, show: cueOf(action, 'rise'), camera: shot(staged.shots?.rise ?? CALL, 420), sound: 'ultCall', duration: staged.rise },
    { message: '', action: { ...action, phase: 'strike' }, cutIn: true, cinema: dark, show: cueOf(action, 'strike'), camera: shot(staged.shots?.strike ?? reach, 260), duration: staged.strike + (spoken ? 0 : lead) },
  ]
}

// The light stays low until the last effect. The camera is back, so every number is in sight
export const underLights = (beat: Beat, { skillId }: Action): Beat => ({
  cinema: Math.min(0.42, (sceneOf(skillId ?? '').dark ?? DARK) * 0.6),
  ...beat,
})

const HIT = { among: 170, last: 460, least: 90, most: 420 }
// As long as the music takes from this blow to the next
function untilNext(id: string, count: number, travel: number) {
  const { blows } = scoreOf(id)
  const [now, next] = [blows[count - 1], blows[count]]
  return now === undefined || next === undefined ? HIT.among : Math.max(HIT.least, Math.min(HIT.most, Math.round((next - now) * 1000) - travel))
}

// While the music has a time for the next blow, no word holds it up
export const keepsTime = ({ skillId }: Action, count: number) => count > 0 && count < scoreOf(skillId ?? '').blows.length

// The blows of an ultimate follow each other closely, each with its own way there
export function ultimateHit(beat: Beat, event: BattleEvent, action: Action, count: number, more: boolean): Beat[] {
  if (!('unit' in event) || !action.skillId) return [beat]
  const { shot } = sceneOf(action.skillId)
  const lights = (one: Beat) => underLights(one, action)
  // Between many blows the scene speaks alone
  const effects = more ? beat.effects?.filter(({ kind }) => kind !== 'impact') : beat.effects
  const landing: Beat = { ...beat, effects, show: cueOf(action, 'hit', event.unit, count), duration: more ? untilNext(action.skillId, count, shot ?? 0) : HIT.last }
  return shot ? [lights({ message: '', action, show: cueOf(action, 'shot', event.unit, count), duration: shot }), lights(landing)] : [lights(landing)]
}
