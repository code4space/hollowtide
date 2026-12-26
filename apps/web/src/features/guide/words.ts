import { FEATURE_NEWS } from './features'
import type { News } from './unlocks'

export const FAREWELL = 'That is all I know, and you know it now too. It is all in the Journal, under Lessons. The rest the sea can tell you.'

export function wordsOf(news: News): string {
  if (news.kind === 'goodbye') return `Perrin: ${FAREWELL}`
  const told = news.features.map((feature) => FEATURE_NEWS[feature])
  return told.length === 1 ? `Open now: ${told[0]!.name}. ${told[0]!.line}` : `Open now: ${told.map(({ name }) => name).join(', ')}`
}
