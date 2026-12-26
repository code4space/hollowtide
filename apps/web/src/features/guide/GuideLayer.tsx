import { useCallback, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import type { Feature, JourneyStepView, PlayerView } from '@hollowtide/contracts'
import { useGetPracticeQuery } from '../../api/endpoints'
import { openOffer } from '../gacha/show/memory'
import { offerAt, type Offer } from '../practice/offers'
import { CoachMark } from './CoachMark'
import { doorOf, isOpen } from './doors'
import { GuideCard } from './GuideCard'
import type { Hint } from './hints'
import { useHushed, useIsAside, useIsGone } from './hush'
import { useGuideMemory, withMore } from './memory'
import { NewsCard } from './NewsCard'
import { OfferCard } from './OfferCard'
import { nextNews, toldByPerrin, type News } from './unlocks'
import { useShownHint } from './useShownHint'
import { wordsOf } from './words'

// Nobody talks across these
const SCENES = ['/battle', '/duel/battle', '/starter']
const HARBOUR = '/'
// Maps fill the page and have sea to spare
const MAPS = ['/adventure', '/cove']
// The Cove has stories and cards of its own
const STORIES = ['/cove']

// After a reload the page still has to tell what the creature said
const hidesAnswer = (pathname: string) => pathname === '/encounter' && (openOffer()?.touches ?? null) !== null

// These show the task themselves
const showsTask = (pathname: string, search: string) => pathname === HARBOUR || (pathname === '/journal' && new URLSearchParams(search).get('tab') === 'lessons')

function wordsFor(news: News | null, offer: Offer | null, hint: Hint | null, step: JourneyStepView | null) {
  if (news) return wordsOf(news)
  if (offer) return `Perrin: ${offer.tip} ${offer.task}`
  if (hint) return `${hint.title}. ${hint.text}`
  return step ? `Next step: ${step.task}` : ''
}

// Nobody is offered what they know already
function useOffer(wanted: Offer | null) {
  const { data, isLoading } = useGetPracticeQuery(undefined, { skip: !wanted })
  const isNew = data?.lessons.some(({ id, open, done }) => id === wanted?.lesson && open && !done)
  return { offer: isNew ? wanted : null, asking: wanted !== null && isLoading }
}

// Perrin, on top of every page
export function GuideLayer({ player }: { player: PlayerView }) {
  const { journey } = player
  const { step, open } = journey
  const { pathname, search } = useLocation()
  const [memory, remember] = useGuideMemory(player)
  const isGone = useIsGone() || hidesAnswer(pathname)
  const [hushed, isAside] = [useHushed() || isGone, useIsAside()]
  const door = doorOf(pathname)
  const isInside = isOpen(door, open)
  const inScene = SCENES.includes(pathname)
  // One thing at a time, and practice comes before the real thing
  const { offer, asking } = useOffer(hushed || inScene ? null : offerAt(pathname, open, memory.offered))
  const news = hushed || isAside || inScene || offer || asking ? null : nextNews(journey, memory)

  const onHint = useCallback((key: string) => remember(({ hints }) => ({ hints: withMore(hints, key) })), [remember])
  const onSeen = useCallback((features: Feature[]) => remember(({ seen }) => ({ seen: withMore(seen, ...features) })), [remember])
  // An offer tells what it is about
  const onAnswered = ({ feature }: Offer) => remember(({ offered, seen }) => ({ offered: withMore(offered, feature), seen: withMore(seen, feature) }))
  const { shown, dismiss } = useShownHint({ at: step?.at ?? null, seen: memory.hints, awake: !hushed && !news && !offer && !asking, onSeen: onHint })

  const isShown = showsTask(pathname, search)
  const speaks = step !== null && isInside && !inScene && !isShown && !isGone && !news && !offer
  const told = (speaks || isShown) && isInside ? toldByPerrin(journey, memory).join() : ''

  useEffect(() => {
    if (door !== 'open' && isInside && !memory.visited.includes(door)) remember(({ visited }) => ({ visited: withMore(visited, door) }))
  }, [door, isInside, memory.visited, remember])
  useEffect(() => {
    if (isShown && isInside && step) remember(() => ({ told: step.id }))
  }, [isShown, isInside, step, remember])
  useEffect(() => {
    if (told) onSeen(told.split(',') as Feature[])
  }, [told, onSeen])

  return (
    <>
      <p className="sr-only" role="status" data-testid="guide-voice">{wordsFor(news, offer, shown, speaks ? step : null)}</p>
      {news && <NewsCard news={news} onSeen={onSeen} onGoodbye={() => remember(() => ({ goodbye: true }))} />}
      {offer && <OfferCard key={offer.lesson} offer={offer} floats={MAPS.includes(pathname)} onAnswered={() => onAnswered(offer)} />}
      {speaks && (
        <GuideCard
          key={`${step.id} ${step.to === pathname}`}
          step={step}
          here={step.to === pathname}
          aside={shown !== null || isAside || (hushed && STORIES.includes(pathname))}
          floats={MAPS.includes(pathname)}
          memory={memory}
          remember={remember}
        />
      )}
      {shown && <CoachMark key={shown.key} hint={shown} onDone={dismiss} />}
    </>
  )
}
