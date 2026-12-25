import { useCallback, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import type { Feature, JourneyStepView, PlayerView } from '@hollowtide/contracts'
import { CoachMark } from './CoachMark'
import { doorOf, isOpen } from './doors'
import { GuideCard } from './GuideCard'
import type { Hint } from './hints'
import { useHushed } from './hush'
import { useGuideMemory, withMore } from './memory'
import { NewsCard } from './NewsCard'
import { nextNews, type News } from './unlocks'
import { useShownHint } from './useShownHint'
import { wordsOf } from './words'

// Nobody talks across these
const SCENES = ['/battle', '/duel/battle', '/starter']
const HARBOUR = '/'
// Maps fill the page and have sea to spare
const MAPS = ['/adventure', '/cove']
// The Cove has stories and cards of its own
const STORIES = ['/cove']

// These show the task themselves
const showsTask = (pathname: string, search: string) => pathname === HARBOUR || (pathname === '/journal' && new URLSearchParams(search).get('tab') === 'lessons')

function wordsFor(news: News | null, hint: Hint | null, step: JourneyStepView | null) {
  if (news) return wordsOf(news)
  if (hint) return `${hint.title}. ${hint.text}`
  return step ? `Next step: ${step.task}` : ''
}

// Perrin, on top of every page
export function GuideLayer({ player }: { player: PlayerView }) {
  const { journey } = player
  const { step, open } = journey
  const { pathname, search } = useLocation()
  const [memory, remember] = useGuideMemory(player)
  const hushed = useHushed()
  const door = doorOf(pathname)
  const isInside = isOpen(door, open)
  const inScene = SCENES.includes(pathname)
  const news = hushed || inScene ? null : nextNews(journey, memory)

  const onHint = useCallback((key: string) => remember(({ hints }) => ({ hints: withMore(hints, key) })), [remember])
  const onSeen = (features: Feature[]) => remember(({ seen }) => ({ seen: withMore(seen, ...features) }))
  const { shown, dismiss } = useShownHint({ at: step?.at ?? null, seen: memory.hints, awake: !hushed && !news, onSeen: onHint })

  const isShown = showsTask(pathname, search)
  const speaks = step !== null && isInside && !inScene && !isShown && !news

  useEffect(() => {
    if (door !== 'open' && isInside && !memory.visited.includes(door)) remember(({ visited }) => ({ visited: withMore(visited, door) }))
  }, [door, isInside, memory.visited, remember])
  useEffect(() => {
    if (isShown && isInside && step) remember(() => ({ told: step.id }))
  }, [isShown, isInside, step, remember])

  return (
    <>
      <p className="sr-only" role="status" data-testid="guide-voice">{wordsFor(news, shown, speaks ? step : null)}</p>
      {news && <NewsCard news={news} onSeen={onSeen} onGoodbye={() => remember(() => ({ goodbye: true }))} />}
      {speaks && (
        <GuideCard
          key={`${step.id} ${step.to === pathname}`}
          step={step}
          here={step.to === pathname}
          aside={shown !== null || (hushed && STORIES.includes(pathname))}
          floats={MAPS.includes(pathname)}
          memory={memory}
          remember={remember}
        />
      )}
      {shown && <CoachMark key={shown.key} hint={shown} onDone={dismiss} />}
    </>
  )
}
