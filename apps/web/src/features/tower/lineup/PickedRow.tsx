import { useGetCreatureQuery } from '../../../api/endpoints'
import { TEAM_SIZE } from '../../../lib/game'
import { CreatureImage } from '../../../ui/CreatureImage'

function Picked({ id, onRemove }: { id: string; onRemove: () => void }) {
  const { data } = useGetCreatureQuery(id)
  if (!data) return <span className="trio-seat">...</span>
  const { sprite, name, elements } = data.species
  return (
    <button type="button" className="trio-seat" aria-label={`Take out ${name}`} onClick={onRemove} data-testid="picked-out">
      <CreatureImage sprite={sprite} name={name} element={elements[0]!} alt="" />
      <span>{name}</span>
      <b aria-hidden>x</b>
    </button>
  )
}

// Always in reach, whatever page the roster shows
export function PickedRow({ team, onRemove }: { team: string[]; onRemove: (id: string) => void }) {
  return (
    <ul className="trio-seats" aria-label="Picked">
      {Array.from({ length: TEAM_SIZE }, (_, i) => {
        const id = team[i]
        return <li key={id ?? i}>{id ? <Picked id={id} onRemove={() => onRemove(id)} /> : <span className="trio-seat" data-empty="true">Free</span>}</li>
      })}
    </ul>
  )
}
