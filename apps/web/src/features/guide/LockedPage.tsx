import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import type { Feature, JourneyView } from '@hollowtide/contracts'
import { api, useGetGuideQuery } from '../../api/endpoints'
import { useAppDispatch } from '../../app/store'
import { audio } from '../../audio/AudioManager'
import { emblemOf, uiIcon } from '../../lib/art'
import { Icon } from '../../ui/Icon'
import { Screen } from '../../ui/Screen'
import { ErrorState, Skeleton } from '../../ui/states'
import { FEATURE_NEWS } from './features'
import { StepProgress } from './StepProgress'
import './locked.css'

// The server opens doors first, the page may lag behind
function useCatchUp(serverOpen: boolean) {
  const dispatch = useAppDispatch()
  useEffect(() => {
    if (serverOpen) dispatch(api.util.invalidateTags(['Player']))
  }, [serverOpen, dispatch])
}

export function LockedPage({ feature, journey }: { feature: Feature; journey: JourneyView }) {
  const { name, line, icon, place } = FEATURE_NEWS[feature]
  const guide = useGetGuideQuery(undefined, { refetchOnMountOrArgChange: true })
  const opensWith = guide.data?.locks.find((lock) => lock.feature === feature)?.opensWith
  const { step, open } = journey
  const isNext = step !== null && opensWith === step.task
  useCatchUp(guide.data?.journey.open.includes(feature) ?? false)

  return (
    <Screen title={name} testId="screen-locked">
      <section className="pixel panel locked-door" aria-label="Not open yet">
        <span className="locked-port" data-emblem={place !== undefined}>
          <img src={place ? emblemOf(place) : icon} alt="" draggable={false} />
          <Icon src={uiIcon('lock')} size={48} />
        </span>
        <h2>Not open yet</h2>
        <p>{line}</p>
        {guide.isError && !guide.data && <ErrorState error={guide.error} onRetry={guide.refetch} />}
        {guide.isLoading && <Skeleton height={64} />}
        {opensWith && (
          <div className="slot locked-first" data-testid="locked-first">
            <strong>{isNext ? 'It opens with your next step' : 'It opens after this'}</strong>
            <p>{opensWith}</p>
            {isNext && <StepProgress step={step} />}
          </div>
        )}
        {step && opensWith && !isNext && <p className="muted">Right now: {step.task}</p>}
        <Link className="btn btn-yellow btn-big" to={step?.to ?? '/'} onClick={() => audio.play('click')} data-focus-first data-testid="locked-go">
          Take me there
        </Link>
        {feature === 'arena' && open.includes('collection') && <p className="muted">Only here for your team? <Link to="/collection">Change it in the Collection</Link></p>}
      </section>
    </Screen>
  )
}
