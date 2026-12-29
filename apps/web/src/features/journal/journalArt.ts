import type { GoalView } from '@hollowtide/contracts'
import { personOf } from '../../lib/art'

const STAMP_COLUMNS = [
  'wins', 'guards', 'finishers', 'clean', 'stakes', 'soup', 'places', 'secrets', 'rivals', 'reactions', 'wardens',
  'kin', 'stars', 'evolve', 'trusted', 'skills', 'climb', 'floors', 'combat', 'explore', 'collect', 'tower',
  'winners', 'no', 'one', 'natures', 'chains', 'all', 'habits', 'wishes', 'close', 'soulbound', 'errands',
  'raised', 'mastery', 'trials', 'mill', 'raise',
]
export const STAMP_COUNT = STAMP_COLUMNS.length

// Unknown ladders use their topic
export function stampColumn({ id, topic }: Pick<GoalView, 'id' | 'topic'>): number {
  const column = STAMP_COLUMNS.indexOf(id.split('-')[1] ?? '')
  return column < 0 ? STAMP_COLUMNS.indexOf(topic) : column
}

export const journalArt = (name: string) => `/journal/${name}.png`

const PLACES: Record<string, string> = {
  drybell: 'Drybell Cay', lanternmire: 'Lanternmire', kiln: 'Kiln Atoll', vane: 'The Vane Stacks', stillwater: 'The Standing Sea',
}
const SKETCHES = [
  'drybell-camp', 'drybell-road', 'drybell-warden', 'lanternmire-camp', 'lanternmire-warden', 'kiln-camp', 'kiln-warden',
  'vane-camp', 'vane-warden', 'stillwater-camp', 'stillwater-road', 'stillwater-warden',
]
export function sketchOf(id: string): { src: string; place: string } {
  const name = id.replace('story-', '')
  return {
    src: journalArt(`story-${SKETCHES.includes(name) ? name : SKETCHES[0]!}`),
    place: PLACES[name.split('-')[0]!] ?? 'Somewhere out there',
  }
}

const WARDENS: Record<string, { face: string; name: string }> = {
  drybell: { face: 'isolde', name: 'Isolde Brack' }, lanternmire: { face: 'nettie', name: 'Nettie Sallow' }, kiln: { face: 'tobin', name: 'Tobin Ashgrove' },
  vane: { face: 'orla', name: 'Orla Quill' }, stillwater: { face: 'halden', name: 'Halden Sable' },
}
const FERRY = { face: 'perrin', name: 'Perrin, who steers' }
// Wardens stay unnamed until their entry
export function printOf(id: string): { src: string; name: string } {
  const [, land = '', part] = id.split('-')
  const { face, name } = (part === 'warden' && WARDENS[land]) || FERRY
  return { src: personOf(face), name }
}

const NAMES: Record<string, string> = {
  perrin: 'Perrin', juno: 'Juno', moth: 'Moth', odd: 'Oddment', isolde: 'Isolde', nettie: 'Nettie', tobin: 'Tobin', orla: 'Orla', halden: 'Halden',
}
// Every request carries its sender in the id
export function senderOf(id: string): { name: string; face: string } {
  const key = id.split('-')[1] ?? ''
  const known = Object.hasOwn(NAMES, key) ? key : 'odd'
  return { name: NAMES[known]!, face: journalArt(`face-${known}`) }
}
