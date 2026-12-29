import type { AlmanacEntry, GachaState, OddsResponse } from '@hollowtide/contracts'
import { useGetOddsQuery } from '../../../api/endpoints'
import { iconOf } from '../../../lib/art'
import { formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { QueryState } from '../../../ui/states'
import { TypeBadge } from '../../../ui/TypeBadge'
import { useAlmanacEntries } from '../useAlmanacEntries'
import { RARITY_NAMES } from '../../roster/rarity'
import { TierMark } from './TierMark'

type Row = OddsResponse['places'][number]['encounter'][number]

function Faces({ tier, speciesCount, entries }: Pick<Row, 'tier' | 'speciesCount'> & { entries: readonly AlmanacEntry[] }) {
  const seen = entries.filter(({ source, species }) => source === 'wild' && species?.tier === tier)
  return (
    <ul className="who-faces" aria-label={`${seen.length} of ${speciesCount} kinds met`}>
      {seen.map(({ id, state, species }) => (
        <li key={id} data-state={state}>
          <img src={iconOf(species!.sprite)} alt={state === 'befriended' ? species!.name : `${species!.name}, met`} title={species!.name} width={48} height={48} loading="lazy" />
        </li>
      ))}
      {speciesCount > seen.length && <li data-state="unknown" aria-hidden>{speciesCount - seen.length} not met</li>}
    </ul>
  )
}

export function WhoComes({ state: { place, standing, pity, favoured, lures } }: { state: GachaState }) {
  const odds = useGetOddsQuery()
  const entries = useAlmanacEntries()
  return (
    <QueryState query={odds}>
      {({ places, kindsNeeded, pity: { rareTier, guaranteedAt, growsFrom, growsBy }, trailChance, factors }) => (
        <>
          <p>One search brings one guest. The share of a tier that is still closed to you goes to all the others. Searches and charms are only earned by playing.</p>
          <table className="table who-table">
            <thead>
              <tr><th scope="col">Tier</th><th scope="col">Share</th><th scope="col">Each kind</th><th scope="col">Comes</th>{entries && <th scope="col">Who</th>}</tr>
            </thead>
            <tbody>
              {places.find(({ id }) => id === place)!.encounter.map((row) => ({ ...row, needed: kindsNeeded.find(({ tier }) => tier === row.tier)?.kinds ?? 0 })).map((row) => (
                <tr key={row.tier} data-closed={standing.kinds < row.needed || undefined}>
                  <th scope="row"><TierMark tier={row.tier} /> <span className="who-word">{RARITY_NAMES[row.tier]}</span></th>
                  <td>{formatChance(row.chance)}</td>
                  <td>{row.speciesCount ? formatChance(row.chance / row.speciesCount) : ''}</td>
                  <td className="who-from">{row.needed ? `from ${row.needed} kinds` : 'always'}</td>
                  {entries && <td><Faces tier={row.tier} speciesCount={row.speciesCount} entries={entries} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="rules">
            <dt>The rare one</dt>
            <dd>From search {growsFrom} without tier {rareTier} or higher, each search adds {growsBy} points to its chance, and search {guaranteedAt} is certain. Right now it is <strong>{formatChance(pity.chance)}</strong>. This needs tier {rareTier} to be open to you.</dd>
            <dt>Trails</dt>
            <dd>While somebody who got away is still about, {formatChance(trailChance)} of all searches follow a trail and bring one of them back.</dd>
            <dt>The tide of the day</dt>
            <dd className="rules-tide">{favoured.elements.map((element) => <TypeBadge key={element} element={element} />)} <span>Within a tier, these come {factors.favoured} times as often today.</span></dd>
            <dt>Scattered bait</dt>
            <dd>{lures.map(({ charm, cost, text, shift }) => `${cost} ${RESOURCE_NAMES[charm]}s: ${text.charAt(0).toLowerCase()}${text.slice(1)}${shift ? ` (${formatChance(shift.to)} instead of ${formatChance(shift.from)})` : ''}`).join('. ')}.</dd>
          </dl>
        </>
      )}
    </QueryState>
  )
}
