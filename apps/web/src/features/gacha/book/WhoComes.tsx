import type { AlmanacEntry, OddsResponse, Tier } from '@hollowtide/contracts'
import { useGetOddsQuery } from '../../../api/endpoints'
import { iconOf } from '../../../lib/art'
import { formatChance } from '../../../lib/game'
import { QueryState } from '../../../ui/states'
import { useAlmanacEntries } from '../useAlmanacEntries'

type Row = OddsResponse['encounter'][number]

function Faces({ tier, speciesCount, entries }: Pick<Row, 'tier' | 'speciesCount'> & { entries: readonly AlmanacEntry[] }) {
  const seen = entries.filter(({ source, species }) => source === 'wild' && species?.tier === tier)
  return (
    <ul className="who-faces" aria-label={`${seen.length} of ${speciesCount} kinds met`}>
      {seen.map(({ id, state, species }) => (
        <li key={id} data-state={state}>
          <img src={iconOf(species!.sprite)} alt={state === 'befriended' ? species!.name : `${species!.name}, met`} title={species!.name} width={48} height={48} loading="lazy" />
        </li>
      ))}
      {Array.from({ length: Math.max(0, speciesCount - seen.length) }, (_, i) => <li key={`new-${i}`} data-state="unknown" aria-hidden>?</li>)}
    </ul>
  )
}

// On the sure draw the lower tiers stay at home
function sureChance(odds: readonly Row[], rareTier: Tier, { tier, chance }: Row) {
  const total = odds.filter((row) => row.tier >= rareTier).reduce((sum, row) => sum + row.chance, 0)
  return tier >= rareTier && total ? formatChance((chance / total) * 100) : '0%'
}

export function WhoComes() {
  const odds = useGetOddsQuery()
  const entries = useAlmanacEntries()
  return (
    <QueryState query={odds}>
      {({ encounter, pity: { rareTier, guaranteedAt } }) => (
        <>
          <p>
            Every guest costs one draw and comes with the same chances, alone or in a party. Within {guaranteedAt} draws a tier {rareTier} or higher is sure to come.
            Draws and charms are only earned by playing.
          </p>
          <table className="table who-table">
            <thead>
              <tr><th scope="col">Tier</th><th scope="col">Chance</th><th scope="col">On the sure draw</th><th scope="col">Each kind</th>{entries && <th scope="col">Who</th>}</tr>
            </thead>
            <tbody>
              {encounter.map((row) => (
                <tr key={row.tier}>
                  <th scope="row"><span className="who-tier" data-tier={row.tier}>{row.tier}</span></th>
                  <td>{formatChance(row.chance)}</td>
                  <td>{sureChance(encounter, rareTier, row)}</td>
                  <td>{row.speciesCount ? formatChance(row.chance / row.speciesCount) : ''}</td>
                  {entries && <td><Faces tier={row.tier} speciesCount={row.speciesCount} entries={entries} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </QueryState>
  )
}
