import { useGetOddsQuery } from '../../../api/endpoints'
import { resourceIcon } from '../../../lib/art'
import { CHARMS, formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { QueryState } from '../../../ui/states'

export function CharmOdds() {
  const odds = useGetOddsQuery()
  return (
    <QueryState query={odds}>
      {({ catch: rows, pity: { bonusPerFailedThrow } }) => (
        <>
          <p>
            Each refusal adds {bonusPerFailedThrow} points to every charm, for as long as the guest stays. How long the light circles a charm
            follows the tier of the guest, never the answer.
          </p>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Tier</th>
                {CHARMS.map((charm) => <th scope="col" key={charm}><Icon src={resourceIcon(charm)} size={32} label={RESOURCE_NAMES[charm]} /></th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ tier, chances }) => (
                <tr key={tier}>
                  <th scope="row"><span className="who-tier" data-tier={tier}>{tier}</span></th>
                  {CHARMS.map((charm) => <td key={charm}>{formatChance(chances[charm])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </QueryState>
  )
}
