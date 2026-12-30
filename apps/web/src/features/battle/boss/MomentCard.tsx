import { useEffect } from 'react'
import type { Frame } from '../frame'
import { rememberSleeper } from './known'
import type { SleeperShow } from './types'
import './moment.css'

// Moments nobody acts in
const CLOSED = ['wakes', 'gathers', 'falls', 'reels', 'sinks', 'sleeps', 'gloats']

// Name and words of a great moment, and the light that comes with it
export function MomentCard({ show, frame, still }: { show: SleeperShow; frame?: Frame; still: boolean }) {
  const { moment, card } = frame?.boss ?? {}
  const met = moment === 'wakes' && Boolean(card)
  useEffect(() => { if (met) rememberSleeper(show.id) }, [met, show.id])
  if (!moment) return null
  const bright = moment === 'turns' || met
  return (
    <>
      <i className="boss-moment" hidden />
      {!still && CLOSED.includes(moment) && moment !== 'reels' && <div className="bars" aria-hidden><i /><i /></div>}
      {!still && bright && <i className="boss-burst" aria-hidden />}
      {card && (
        <div className="boss-card" data-moment={moment} data-testid="boss-card" aria-hidden>
          <p>
            <small>{card.over}</small>
            <strong>{card.title}</strong>
            {card.text && <span>{card.text}</span>}
          </p>
        </div>
      )}
    </>
  )
}
