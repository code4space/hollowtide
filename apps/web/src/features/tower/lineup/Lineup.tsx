import { useState } from 'react'
import { useGetCreatureQuery } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { useShortcuts } from '../../../input'
import { TEAM_SIZE } from '../../../lib/game'
import { CreatureImage } from '../../../ui/CreatureImage'
import { KeyHint } from '../../../ui/KeyCap'
import { CrewSheet, type Foes } from '../../roster/crew'
import './lineup.css'

function Member({ id }: { id: string }) {
  const { data } = useGetCreatureQuery(id)
  if (!data) return <span className="trio-card" data-empty="true"><span className="trio-face" /><strong>...</strong></span>
  const { species, level } = data
  return (
    <span className="trio-card">
      <span className="trio-face"><CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} alt="" /></span>
      <strong>{species.name}</strong>
      <span>Lv {level}</span>
    </span>
  )
}

const Free = () => <span className="trio-card" data-empty="true"><span className="trio-face" /><strong>Empty</strong></span>

interface Props {
  team: string[]
  // What the members are called here
  noun: string
  foes?: Foes
  hint?: string
  onChange: (team: string[]) => void
}

// One big button for thumbs
export function Lineup({ team, noun, foes, hint, onChange }: Props) {
  const [open, setOpen] = useState(false)
  useShortcuts({ t: { label: `Choose ${noun}`, run: () => setOpen(true) } })

  return (
    <>
      <button type="button" className="trio" onClick={() => { audio.play('click'); setOpen(true) }} aria-keyshortcuts="t" data-testid="choose-team">
        <span className="sr-only">Choose {noun}, {team.length} of {TEAM_SIZE} picked: </span>
        {Array.from({ length: TEAM_SIZE }, (_, i) => (team[i] ? <Member key={team[i]} id={team[i]} /> : <Free key={i} />))}
        <span className="trio-change">{team.length ? 'Change' : 'Choose'}<KeyHint name="t" /></span>
      </button>
      {open && <CrewSheet title={`Choose ${noun}`} team={team} foes={foes} hint={hint} onDone={onChange} onClose={() => setOpen(false)} />}
    </>
  )
}
