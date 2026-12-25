import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '../../app/store'
import { audio } from '../../audio/AudioManager'
import { useBack } from '../../input'
import { personOf } from '../../lib/art'
import { Button } from '../../ui/Button'
import type { Offer } from '../practice/offers'
import { practiseFirst } from '../practice/practiceSlice'
import { isFighting, useLesson } from '../practice/useLesson'
import { useRoom } from './useRoom'
import './card.css'

interface Props { offer: Offer; floats: boolean; onAnswered: () => void }

// Asked once, and no is a good answer
export function OfferCard({ offer: { lesson, battle, at, tip, task }, floats, onAnswered }: Props) {
  const card = useRoom<HTMLElement>()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { begin, starting, error } = useLesson()
  useBack(onAnswered)
  useEffect(() => { audio.play('notify', { level: 0.7 }) }, [])
  // An open fight has to end first, the board says so
  useEffect(() => {
    if (isFighting(error)) void navigate('/practice')
  }, [error, navigate])

  return (
    <aside ref={card} className="pixel guide-card" data-offer data-floats={floats} aria-label="An offer from Perrin" data-testid="lesson-offer" data-lesson={lesson}>
      <img src={personOf('perrin')} alt="" width={48} height={48} draggable={false} />
      <div className="guide-words">
        <p className="guide-tip"><strong>Perrin</strong> {tip}</p>
        <p className="guide-task">{task}</p>
      </div>
      <div className="guide-answers">
        <Button tone="white" onClick={onAnswered} data-testid="offer-no">Not now</Button>
        <Button
          tone="yellow"
          disabled={starting !== null}
          onClick={async () => {
            dispatch(practiseFirst({ lesson, to: at }))
            await begin({ id: lesson, battle })
            onAnswered()
          }}
          data-testid="offer-yes"
        >
          Show me
        </Button>
      </div>
    </aside>
  )
}
