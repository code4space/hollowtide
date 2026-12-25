import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { JourneyStepView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { personOf, uiIcon } from '../../lib/art'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import type { GuideMemory } from './memory'
import { StepProgress } from './StepProgress'
import './card.css'

interface Props {
  step: JourneyStepView
  // The task is done on this very page
  here: boolean
  // Somebody else is speaking
  aside: boolean
  // Takes no room on wide screens
  floats: boolean
  memory: GuideMemory
  remember: (change: () => Partial<GuideMemory>) => void
}

// The page moves down by this much
function useRoom<T extends HTMLElement>() {
  const card = useRef<T>(null)
  useLayoutEffect(() => {
    if (!card.current || typeof ResizeObserver === 'undefined') return
    const { style } = document.documentElement
    const observer = new ResizeObserver(([entry]) => style.setProperty('--guide-room', `${entry!.target.clientHeight}px`))
    observer.observe(card.current)
    return () => {
      observer.disconnect()
      style.removeProperty('--guide-room')
    }
  }, [])
  return card
}

const Perrin = () => <img src={personOf('perrin')} alt="" width={48} height={48} draggable={false} />

export function GuideCard({ step, here, aside, floats, memory, remember }: Props) {
  const isNew = memory.told !== step.id
  const [open, setOpen] = useState(!memory.folded && (isNew || !here))
  const shown = open && !aside

  useEffect(() => {
    if (shown) remember(() => ({ told: step.id }))
  }, [shown, step.id, remember])

  function fold(folded: boolean) {
    audio.play('page')
    setOpen(!folded)
    remember(() => ({ folded }))
  }

  if (shown) return <Card step={step} here={here} floats={floats} onFold={() => fold(true)} />
  return <Token step={step} floats={floats} isNew={isNew} onOpen={() => fold(false)} />
}

function Token({ step, floats, isNew, onOpen }: Pick<Props, 'step' | 'floats'> & { isNew: boolean; onOpen: () => void }) {
  const token = useRoom<HTMLButtonElement>()
  return (
    <button ref={token} type="button" className="guide-token" data-floats={floats} data-new={isNew} aria-expanded={false} aria-label={`Next step: ${step.task}`} onClick={onOpen} data-testid="guide-token">
      <Perrin />
      <span className="guide-token-task">{step.task}</span>
      {step.target > 1 && <span className="num">{step.progress}/{step.target}</span>}
    </button>
  )
}

function Card({ step, here, floats, onFold }: Pick<Props, 'step' | 'here' | 'floats'> & { onFold: () => void }) {
  const card = useRoom<HTMLElement>()
  return (
    <aside ref={card} className="pixel guide-card" data-floats={floats} aria-label="Next step" data-testid="guide-card">
      <Perrin />
      <div className="guide-words">
        <p className="guide-tip"><strong>Perrin</strong> {step.tip}</p>
        <p className="guide-task">{step.task}</p>
        <StepProgress step={step} />
      </div>
      <div className="guide-answers">
        {!here && <Link className="btn btn-yellow" to={step.to} onClick={() => audio.play('click')} data-testid="guide-go">Take me there</Link>}
        <Button className="btn-icon" tone="white" aria-label="Fold away" aria-expanded onClick={onFold} data-testid="guide-fold">
          <Icon src={uiIcon('minus')} />
        </Button>
      </div>
    </aside>
  )
}
