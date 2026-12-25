import { useGetOddsQuery } from '../../api/endpoints'
import { resourceIcon } from '../../lib/art'
import { CHARMS, formatChance, RESOURCE_NAMES } from '../../lib/game'
import { Icon } from '../../ui/Icon'
import { Modal } from '../../ui/Modal'
import { QueryState } from '../../ui/states'

export function OddsSheet({ onClose }: { onClose: () => void }) {
  const odds = useGetOddsQuery()
  return (
    <Modal title="Odds" onClose={onClose} testId="odds-sheet">
      <QueryState query={odds}>
        {({ encounter, catch: catchOdds, pity }) => (
          <div className="stack">
            <p>
              A tier {pity.rareTier} or higher encounter is guaranteed within {pity.guaranteedAt} draws. Each failed throw
              adds {formatChance(pity.bonusPerFailedThrow)} to the catch chance. Draws and charms are only earned by playing.
            </p>
            <p className="muted">The light around a charm always beats three times. It never hints at the answer.</p>
            <h3>Who you meet</h3>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Tier</th>
                  <th scope="col">Chance</th>
                  <th scope="col">Species</th>
                </tr>
              </thead>
              <tbody>
                {encounter.map((row) => (
                  <tr key={row.tier}>
                    <th scope="row">{row.tier}</th>
                    <td>{formatChance(row.chance)}</td>
                    <td>{row.speciesCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h3>Catch chance per charm</h3>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Tier</th>
                  {CHARMS.map((charm) => (
                    <th scope="col" key={charm}>
                      <Icon src={resourceIcon(charm)} size={32} label={RESOURCE_NAMES[charm]} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {catchOdds.map((row) => (
                  <tr key={row.tier}>
                    <th scope="row">{row.tier}</th>
                    {CHARMS.map((charm) => (
                      <td key={charm}>{formatChance(row.chances[charm])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
    </Modal>
  )
}
