import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { PracticeView, Resource } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { resourceIcon, uiIcon } from '../../../lib/art'
import { RESOURCE_NAMES } from '../../../lib/game'
import { Familiar } from '../../../life/Familiar'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { NOTES } from '../lessons'

interface Props {
  lesson: PracticeView
  index: number
  isNext: boolean
  isStarting: boolean
  isBusy: boolean
  opensWith?: string
  onStart: () => void
}

function Pay({ reward }: Pick<PracticeView, 'reward'>) {
  return (
    <p className="slate-pay">
      <span>First time</span>
      {(Object.entries(reward) as [Resource, number][]).map(([resource, amount]) => (
        <span key={resource} className="num"><img src={resourceIcon(resource)} alt={RESOURCE_NAMES[resource]} width={24} height={24} />{amount}</span>
      ))}
    </p>
  )
}

export function Slate({ lesson, index, isNext, isStarting, isBusy, opensWith, onStart }: Props) {
  const { id, title, text, teaches, open, done, reward } = lesson
  const state = !open ? 'locked' : done ? 'done' : 'open'
  return (
    <li className="slate" data-state={state} data-next={isNext} style={{ '--i': index } as CSSProperties} data-testid={`practice-${id}`}>
      {/* Whoever has to wait sleeps */}
      <Familiar form={NOTES[id].form} seed={`practice-${id}`} className="slate-familiar" hold={open ? null : 'sleep'} signs={open} />
      <div className="pixel night slate-board">
        <h3>{title}</h3>
        <div className="slate-text">
          <p>{text}</p>
          <ul aria-label="What it teaches">{teaches.map((skill) => <li key={skill}>{skill}</li>)}</ul>
        </div>
        {state === 'locked' && <p className="slate-lock"><Icon src={uiIcon('lock')} size={16} /> <span><b>First:</b> {opensWith ?? 'follow the guide a little further'}</span></p>}
        {state === 'open' && <Pay reward={reward} />}
        {state === 'done' && <p className="slate-done"><Icon src={uiIcon('check')} size={16} /> Learned</p>}
        {open && (
          <div className="slate-answers">
            <Button
              weight={isNext ? 'primary' : 'normal'}
              tone="dark"
              disabled={isBusy}
              onClick={onStart}
              data-focus-first={isNext || undefined}
              aria-label={`${done ? 'Play again' : 'Begin'}: ${title}`}
              data-testid={`practice-start-${id}`}
            >
              {isStarting ? 'Wading in...' : done ? 'Again' : 'Begin'}
            </Button>
            {id === 'elements' && <Link className="btn btn-quiet slate-wheel" to="/practice/elements" onClick={() => audio.play('page')} data-testid="open-wheel">The wheel</Link>}
          </div>
        )}
      </div>
    </li>
  )
}
