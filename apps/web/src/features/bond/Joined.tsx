import { useEffect, useRef, useState } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { natureIcon, roleIcon } from '../../lib/art'
import { NATURE_NAMES } from '../../lib/game'
import { prefersReducedMotion } from '../../lib/motion'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { TypeBadge } from '../../ui/TypeBadge'
import { Diorama } from '../diorama'
import { NATURE_LINES } from './words'
import './joined.css'

const PHASES = ['dusk', 'shape', 'met'] as const
const LASTS = { dusk: 1100, shape: 2300 }

function useMeeting() {
  const [at, setAt] = useState(() => (prefersReducedMotion() ? PHASES.length - 1 : 0))
  const phase = PHASES[at]!
  useEffect(() => {
    if (phase === 'met') {
      audio.jingle('caught')
      return
    }
    const timer = setTimeout(() => setAt(at + 1), LASTS[phase])
    return () => clearTimeout(timer)
  }, [at, phase])
  return { phase, skip: () => setAt(PHASES.length - 1) }
}

function useOpenDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) {
      if (dialog.showModal) dialog.showModal()
      else dialog.setAttribute('open', '')
      // Enter must not skip it by accident
      dialog.focus()
    }
    return () => dialog?.close?.()
  }, [])
  return ref
}

// Someone walks out of the dusk and stays
export function Joined({ creature: { species, level, bond }, onDone }: { creature: CreatureView; onDone: () => void }) {
  const dialog = useOpenDialog()
  const { phase, skip } = useMeeting()
  const met = phase === 'met'
  return (
    <dialog
      ref={dialog}
      className="bond-joined"
      tabIndex={-1}
      data-phase={phase}
      aria-label="A new Familiar"
      data-testid="joined"
      onCancel={(event) => {
        event.preventDefault()
        if (met) onDone()
        else skip()
      }}
    >
      <Diorama className="bond-joined-stage" element={species.elements[0]!} sprite={species.sprite} unknown={!met} />
      <span className="bond-joined-dusk" aria-hidden />
      <p className="sr-only" role="status">{met && `${species.name} has joined you.`}</p>
      {!met && <p className="bond-joined-hush">Somebody has been waiting to be asked.</p>}
      {met && (
        <header className="timber bond-joined-name" data-testid="joined-name">
          <h2>{species.name}</h2>
          <p>walks with you now</p>
          <p className="bond-joined-traits">
            <span>Level {level}</span>
            <span><Icon src={roleIcon(species.role)} /> {species.role}</span>
            {species.elements.map((element) => <TypeBadge key={element} element={element} />)}
          </p>
        </header>
      )}
      {met && (
        <div className="bond-joined-foot">
          <p className="pixel night bond-joined-nature">
            <Icon src={natureIcon(bond.nature)} size={48} />
            <span><b>{NATURE_NAMES[bond.nature]}</b> {NATURE_LINES[bond.nature]}</span>
          </p>
          <Button autoFocus weight="primary" onClick={onDone} data-testid="joined-done">Welcome aboard</Button>
        </div>
      )}
      {!met && <Button tone="dark" className="bond-joined-skip" onClick={skip} data-testid="joined-skip">Skip</Button>}
    </dialog>
  )
}
