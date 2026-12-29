import { useState } from 'react'
import type { CommandId, LineupView, ShiftView, SynergyView } from '@hollowtide/contracts'
import { commandIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { shiftIcon } from '../dossier/shiftArt'
import type { Member } from '../team/useTeam'
import { Face } from './Faces'

const isKnown = (kind: SynergyView['kind']): kind is Extract<SynergyView['kind'], ShiftView['kind']> => kind !== 'trait' && kind !== 'command'
export function synergyIcon({ kind, icon }: Pick<SynergyView, 'kind' | 'icon'>): string {
  if (kind === 'command' && icon) return commandIcon(icon as CommandId)
  return isKnown(kind) ? shiftIcon({ kind, icon: icon as ShiftView['icon'] }) : uiIcon('paw')
}

// The rope runs from the first to the last who has a part in it
function Rope({ held }: { held: boolean[] }) {
  const [from, to] = [held.indexOf(true), held.lastIndexOf(true)]
  if (from < 0) return null
  return (
    <span className="plan-rope" aria-hidden>
      {to > from && <i className="plan-rope-line" style={{ gridColumn: `${from + 1} / ${to + 2}`, marginInline: `calc(50% / ${to - from + 1})` }} />}
      {held.map((isIn, at) => isIn && <i key={at} className="plan-knot" style={{ gridColumn: at + 1 }} />)}
    </span>
  )
}

// The faces of a lineup, and what ties them together
export function Links({ lineup: { members, synergies }, crew }: { lineup: LineupView; crew: Member[] }) {
  const [open, setOpen] = useState(0)
  const shown = synergies[open]
  const names = members.map(({ creatureId }) => crew.find(({ id }) => id === creatureId)?.data?.species.name)
  const held = members.map(({ creatureId }, at) => shown !== undefined && (shown.who.includes(creatureId) || shown.who.includes(names[at] ?? '')))
  return (
    <div className="plan-links">
      <ul className="plan-crew">
        {members.map(({ creatureId, job }, at) => (
          <li key={creatureId} data-held={held[at]}>
            <Face id={creatureId} />
            <b>{names[at] ?? '...'}</b>
            <span>{job}</span>
          </li>
        ))}
      </ul>
      {shown && (
        <>
          <Rope held={held} />
          <div className="plan-ties" role="group" aria-label="What ties them together">
            {synergies.map((synergy, index) => (
              <button key={`${synergy.kind}-${synergy.name}`} type="button" className="plan-tie" aria-pressed={index === open} onClick={() => setOpen(index)} data-testid={`tie-${index}`}>
                <Icon src={synergyIcon(synergy)} />{synergy.name}
              </button>
            ))}
          </div>
          <p className="plan-told" aria-live="polite" data-testid="tie-text"><b>{names.filter((name, at) => name && held[at]).join(' + ') || shown.name}</b> {shown.text}</p>
        </>
      )}
    </div>
  )
}
