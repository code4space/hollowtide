import { useGetCreatureQuery } from '../../../api/endpoints'
import { CreatureImage } from '../../../ui/CreatureImage'

export function Face({ id }: { id: string }) {
  const { currentData: creature, isError } = useGetCreatureQuery(id)
  if (!creature) return <span className="ideas-face" data-empty="true" title={isError ? 'No longer with you' : undefined}>{isError ? '?' : ''}</span>
  const { species, bond } = creature
  return (
    <span className="ideas-face" data-element={species.elements[0]} title={species.name}>
      <CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} look={bond.look} />
    </span>
  )
}
export const Faces = ({ ids }: { ids: readonly string[] }) => <span className="ideas-faces">{ids.map((id) => <Face key={id} id={id} />)}</span>
