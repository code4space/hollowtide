import type { CreatureView, ProgramId, ShiftForecast } from '@hollowtide/contracts'
import { counted } from '../../lib/counted'
import { TEAM_SIZE } from '../../lib/game'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

// How long something still takes, as people say it
export function timeWords(ms: number): string {
  if (ms <= 0) return 'any moment now'
  if (ms < 2 * MINUTE) return 'a minute or so'
  if (ms < 10 * MINUTE) return 'a few minutes'
  if (ms < 50 * MINUTE) return `about ${Math.round(ms / MINUTE / 5) * 5} minutes`
  const hours = Math.round(ms / HOUR)
  return hours <= 1 ? 'about an hour' : `about ${hours} hours`
}

type Learner = Pick<CreatureView, 'level' | 'levelCap' | 'star'>
type Teacher = { level: number; species: { name: string } } | null
const isStar = ({ levelCap }: Learner, teacher: Teacher) => teacher !== null && levelCap < teacher.level

// Why somebody cannot go, on its picture and in full
export interface Excuse { short: string; text: string }
export const EXCUSES = {
  mill: { short: 'At the mill', text: 'It is at the mill already.' }, ashore: { short: 'Ashore', text: 'It is out on an expedition.' }, climbing: { short: 'In the Spire', text: 'It is climbing the Spire.' },
} as const satisfies Record<string, Excuse>
export const knowsItAll = (creature: Learner, teacher: Teacher): Excuse => ({ short: isStar(creature, teacher) ? 'Needs a star' : 'Knows it all', text: nothingToLearn(creature, teacher) })

// Why it cannot learn a thing here
export function nothingToLearn(creature: Learner, teacher: Teacher): string {
  if (!teacher) return 'Nobody is left who could show it more.'
  if (isStar(creature, teacher)) return `It has learned all it can with ${counted(creature.star, 'star')}.`
  return creature.level > teacher.level ? 'Nobody at home knows more than it does.' : `It knows everything ${teacher.species.name} could show it.`
}

// Where learning ends, and who stands there
export function ceilingWords(creature: Learner, teacher: Teacher, levelTo: number): string {
  if (isStar(creature, teacher)) return `Stops at level ${levelTo}: beyond that it needs another star.`
  return `Stops at level ${levelTo}: that is as much as ${teacher?.species.name ?? 'anybody'} can show it.`
}

export const levelWords = (from: number, to: number) => (to > from ? `level ${from} to ${to}` : `still level ${from}`)
export const hoursWords = (hours: number) => counted(hours, 'hour')
export const expWords = ({ exp }: Pick<ShiftForecast, 'exp'>) => (exp ? `${exp} experience` : 'No experience')

export const PURPOSES: Record<ProgramId, string> = { wheel: 'To learn', errands: 'For treats and dust', songs: 'For an echo' }
export const AT_WORK: Record<ProgramId, string> = { wheel: 'Turning the wheel', errands: 'Running errands', songs: 'Singing on the beam' }

// What stays when somebody is called home early
export const KEEPS: Record<ProgramId, (soFar: number) => string> = {
  wheel: (soFar) => (soFar ? `It keeps the ${soFar} experience it has earned so far.` : 'It has only just begun, so it would come home with nothing.'),
  errands: () => 'Nothing is delivered yet. It would come home without treats or dust.',
  songs: (soFar) => `The song is not finished, so there is no echo yet.${soFar ? ` It keeps the ${soFar} experience.` : ''}`,
}

export const STAY_HOME = TEAM_SIZE
export const TOO_FEW = `Somebody has to stay with you. Keep ${STAY_HOME} at home.`

export const WELCOME = [
  'Oh. You found it. It stopped when the tide did, and I kept oiling it anyway. Habit.',
  'It wants feet now, not water. Familiars walk it round, and come off it wiser than they went on.',
  'Nobody has to stay. Call them home whenever you like. And never mind Perrin, he says it squeaks.',
] as const
