import { FEATURE_NEWS } from './features'
import type { News } from './unlocks'

export const FAREWELL = 'That is all I know, and you know it now too. It is all in the Journal, under Lessons. The rest the sea can tell you.'

export function wordsOf(news: News): string {
  if (news.kind === 'goodbye') return `Perrin: ${FAREWELL}`
  if (news.kind === 'many') return `Open now: ${news.features.map((feature) => FEATURE_NEWS[feature].name).join(', ')}`
  const { name, line } = FEATURE_NEWS[news.feature]
  return `Open now: ${name}. ${line}`
}
