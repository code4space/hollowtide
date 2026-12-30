import { useEffect, useRef, type KeyboardEvent } from 'react'
import type { Stance } from '@hollowtide/contracts'
import { useBack, useShortcuts } from '../../../input'
import { stanceIcon, uiIcon } from '../../../lib/art'
import { audio } from '../../../audio/AudioManager'
import { Icon } from '../../../ui/Icon'
import { KeyCap } from '../../../ui/KeyCap'
import { Switch } from '../../../ui/Switch'
import type { Helm } from './useHelm'
import './helm.css'

// The cards lie under the board
const COVERED = Object.fromEntries(['5', '6', '7', '8', '9', 'c', 'f'].map((key) => [key, () => audio.play('miss')]))
const STEPS: Record<string, 1 | -1> = { ArrowRight: 1, ArrowDown: 1, d: 1, s: 1, ArrowLeft: -1, ArrowUp: -1, a: -1, w: -1 }

// Four orders, in the place of the cards
export function HelmBoard({ helm: { on, stance, stances, blocked, keeps, call, keep }, onDone }: { helm: Helm; onDone: () => void }) {
  const board = useRef<HTMLDivElement>(null)
  useBack(onDone)

  function choose(id: Stance) {
    const picked = stances.find((one) => one.id === id)
    if (blocked || !picked?.open) return audio.play('miss')
    call(id)
    onDone()
  }
  useShortcuts({ ...COVERED, ...Object.fromEntries(stances.map(({ id, name }, at) => [String(at + 1), { label: name, run: () => choose(id) }])) }, { title: 'First mate' })
  useEffect(() => {
    const orders = board.current
    const first = orders?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? orders?.querySelector<HTMLElement>('button')
    first?.focus({ preventScroll: true })
  }, [])

  // The arrows of the battle belong to the cards
  function step(event: KeyboardEvent) {
    const by = STEPS[event.key]
    if (!by) return
    event.preventDefault()
    event.stopPropagation()
    const stops = [...board.current!.querySelectorAll<HTMLElement>('button, input')]
    const next = stops.indexOf(document.activeElement as HTMLElement) + by
    stops[(next + stops.length) % stops.length]?.focus()
    audio.play('tick')
  }
  return (
    <div ref={board} className="helm-board" role="group" aria-label="Orders for the first mate" onKeyDown={step} data-testid="mate-board">
      <div className="helm-stances">
        {stances.map(({ id, name, text, open, opensWith }, at) => (
          <button key={id} type="button" className="helm-stance" data-open={open && !blocked} aria-pressed={on && stance === id} aria-disabled={!open || blocked !== null || undefined} aria-description={open ? undefined : opensWith ?? undefined} onClick={() => choose(id)} data-testid={`stance-${id}`}>
            <Icon src={open ? stanceIcon(id) : uiIcon('lock')} />
            <span><strong>{name}</strong><small>{open ? text : opensWith}</small></span>
            <span className="move-key"><KeyCap name={String(at + 1)} /></span>
          </button>
        ))}
      </div>
      {!blocked && <Switch label="Start by itself in ordinary fights" note="Until you close the game" checked={keeps} onChange={keep} testId="mate-keeps" />}
    </div>
  )
}
