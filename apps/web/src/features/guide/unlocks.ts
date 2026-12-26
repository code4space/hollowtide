import type { Feature, JourneyStepView, JourneyView } from '@hollowtide/contracts'
import { FEATURE_NEWS } from './features'
import type { GuideMemory } from './memory'

export type News = { kind: 'opened'; features: Feature[] } | { kind: 'goodbye' }

const unseen = ({ open }: Pick<JourneyView, 'open'>, { seen }: Pick<GuideMemory, 'seen'>) => open.filter((feature) => !seen.includes(feature))
const isTaskOf = (step: JourneyStepView | null) => (feature: Feature) => step !== null && FEATURE_NEWS[feature].step === step.id
const isTooEarly = (step: JourneyStepView | null) => (feature: Feature) => step !== null && FEATURE_NEWS[feature].after === step.id

// His task is about these, so they need no card
export const toldByPerrin = (journey: JourneyView, memory: Pick<GuideMemory, 'seen'>) => unseen(journey, memory).filter(isTaskOf(journey.step))

// Compared with what was told, so reloads and other devices change nothing
export function nextNews(journey: JourneyView, memory: Pick<GuideMemory, 'seen' | 'goodbye'>): News | null {
  const { step } = journey
  const [isTask, isEarly] = [isTaskOf(step), isTooEarly(step)]
  const features = unseen(journey, memory).filter((feature) => !isTask(feature) && !isEarly(feature))
  if (features.length) return { kind: 'opened', features }
  return step === null && !memory.goodbye ? { kind: 'goodbye' } : null
}
