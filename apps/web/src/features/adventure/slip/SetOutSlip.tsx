import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { IslandView } from '@hollowtide/contracts'
import { useShortcuts } from '../../../input/shortcuts'
import { TEAM_SIZE } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Drawn } from '../Drawn'

interface Props {
  island: IslandView
  teamSize: number
  // Missing until a team can be changed
  onTeam?: () => void
  busy: boolean
  onSetOut: (campId: string | null) => void
}

export function SetOutSlip({ island, teamSize, onTeam, busy, onSetOut }: Props) {
  const spare = TEAM_SIZE - teamSize
  const starts = [{ id: null, name: 'The ferry pier' }, ...island.nodes.filter((node) => island.camps.includes(node.id))]
  const [chosen, setChosen] = useState<string | null>(island.camps.at(-1) ?? null)
  const ready = teamSize > 0 && !busy
  useShortcuts({ g: { run: () => ready && onSetOut(chosen), label: 'Set out' } }, { title: 'Island' })

  return (
    <section className="pixel panel set-out" aria-label="Set out">
      <header className="slip-head">
        <Drawn name="ferry" />
        <div>
          <h2>Set out</h2>
          <p className="muted">HP carries over between fights. Camps restore everything.</p>
        </div>
      </header>
      {starts.length > 1 && (
        <fieldset className="starts">
          <legend>Start from</legend>
          {starts.map(({ id, name }) => (
            <label className="start-ticket" key={name}>
              <input type="radio" name="camp" checked={chosen === id} onChange={() => setChosen(id)} data-testid={`start-${id ?? 'pier'}`} />
              <Drawn name={id ? 'place-camp' : 'place-drybell-landing'} />
              <span>{name}</span>
            </label>
          ))}
        </fieldset>
      )}
      {spare > 0 && onTeam && (
        <p data-testid="team-hint">
          Your team has room for {spare} more. <button type="button" className="slip-link" onClick={onTeam} data-testid="hint-team">Bring somebody along</button>, or <Link to="/encounter">catch partners</Link>.
        </p>
      )}
      <footer className="slip-foot">
        <Button weight="primary" size="big" className="go" hint="g" data-focus-first disabled={!ready} onClick={() => onSetOut(chosen)} data-testid="set-out">
          {busy ? 'Setting out...' : 'Set out'}
        </Button>
      </footer>
    </section>
  )
}
