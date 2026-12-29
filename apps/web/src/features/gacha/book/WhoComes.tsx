import { useState } from 'react'
import type { AlmanacEntry, GachaState, OddsResponse, PlaceId, PlaceOdds, PlaceView } from '@hollowtide/contracts'
import { useGetOddsQuery } from '../../../api/endpoints'
import { iconOf, originIcon, placeIcon } from '../../../lib/art'
import { formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { SegmentedControl } from '../../../ui/SegmentedControl'
import { QueryState } from '../../../ui/states'
import { TypeBadge } from '../../../ui/TypeBadge'
import { shortName } from '../travel/charted'
import { useAlmanacEntries } from '../useAlmanacEntries'
import { RARITY_NAMES } from '../../roster/rarity'
import { TierMark } from './TierMark'

type Row = PlaceOdds['encounter'][number]

function Faces({ tier, speciesCount, entries }: Pick<Row, 'tier' | 'speciesCount'> & { entries: readonly AlmanacEntry[] }) {
  const seen = entries.filter(({ species }) => species?.tier === tier)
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

type Factors = OddsResponse['factors']
const times = (factor: number) => `${factor} times as often`

// What makes somebody come more often than others of the same tier
function MoreOften({ place, factors, favoured }: { place: PlaceView; factors: Factors; favoured: GachaState['favoured'] }) {
  const passing = place.passing?.species
  return (
    <>
      <dt>New faces</dt>
      <dd>Somebody you have not befriended yet comes {times(factors.fresh)} as others of the same tier.</dd>
      {place.passing && <><dt>Passing through</dt><dd>{passing ? <strong>{passing.name}</strong> : 'Somebody you have never met'} comes {times(factors.passing)} here this week.</dd></>}
      {place.habit.id === 'lens' && <><dt>The Lens</dt><dd>{place.lens ? <><TypeBadge element={place.lens} /> comes {times(factors.lens)} for as long as you point at it.</> : <>Point it at an element, and that one comes {times(factors.lens)}. It is off now.</>}</dd></>}
      {place.habit.id === 'shadows' && <><dt>Two Shadows</dt><dd>Whoever comes brings a second one of the same tier. Somebody grown comes alone, and so does the only one of its tier.</dd></>}
      <dt>The tide of the day</dt>
      <dd className="rules-tide">{favoured.elements.map((element) => <TypeBadge key={element} element={element} />)} <span>These come {times(factors.favoured)} today, wherever you listen.</span></dd>
      <dt>All of these</dt>
      <dd>They multiply each other, and only move shares about inside a tier. How often a tier comes stays as it is.</dd>
    </>
  )
}

export function WhoComes({ state: { place: here, places, standing, pity, favoured, lures } }: { state: GachaState }) {
  const odds = useGetOddsQuery()
  const entries = useAlmanacEntries()
  const [shown, setShown] = useState<PlaceId>(here)
  const place = places.find(({ id }) => id === shown) ?? places[0]!
  return (
    <QueryState query={odds}>
      {({ places: published, kindsNeeded, pity: { rareTier, guaranteedAt, growsFrom, growsBy }, trailChance, factors }) => {
        const { encounter, grown } = published.find(({ id }) => id === place.id) ?? published[0]!
        const locals = entries?.filter(({ places: homes }) => homes?.includes(place.id))
        return (
          <>
            {places.length > 1 && <SegmentedControl label="Which hollow" hideLabel options={places.map(({ id, name }) => ({ value: id, label: shortName(name), icon: placeIcon(id), testId: `odds-${id}` }))} value={place.id} onChange={setShown} />}
            <p>One search brings one guest. The share of a tier that is still closed to you goes to all the others. Searches and charms are only earned by playing.</p>
            <table className="table who-table" data-testid="who-table">
              <thead>
                <tr><th scope="col">Tier</th><th scope="col">Share</th><th scope="col">Each kind</th><th scope="col">Comes</th>{locals && <th scope="col">Who</th>}</tr>
              </thead>
              <tbody>
                {encounter.map((row) => ({ ...row, needed: kindsNeeded.find(({ tier }) => tier === row.tier)?.kinds ?? 0 })).map((row) => (
                  <tr key={row.tier} data-closed={standing.kinds < row.needed || undefined}>
                    <th scope="row"><TierMark tier={row.tier} /> <span className="who-word">{RARITY_NAMES[row.tier]}</span></th>
                    <td>{formatChance(row.chance)}</td>
                    <td>{row.speciesCount ? formatChance(row.chance / row.speciesCount) : ''}</td>
                    <td className="who-from">{row.needed ? `from ${row.needed} kinds` : 'always'}</td>
                    {locals && <td><Faces tier={row.tier} speciesCount={row.speciesCount} entries={locals} /></td>}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="who-grown" data-testid="odds-grown"><Icon src={originIcon('grown')} /><span><strong>{formatChance(grown.chance)}</strong> of all searches here bring somebody who came grown. {formatChance(grown.last)} of those are in the last form of their family.</span></p>
            <dl className="rules">
              <dt>The rare one</dt>
              <dd>From search {growsFrom} without tier {rareTier} or higher, each search adds {growsBy} points to its chance, and search {guaranteedAt} is certain. Right now it is <strong>{formatChance(pity.chance)}</strong> where you are. It counts on when you travel. This needs tier {rareTier} to be open to you.</dd>
              <MoreOften place={place} factors={factors} favoured={favoured} />
              <dt>Trails</dt>
              <dd>While somebody who got away is still about, {formatChance(trailChance)} of all searches follow a trail and bring one of them back.</dd>
              <dt>Scattered bait</dt>
              <dd>{lures.map(({ charm, cost, text, shift }) => `${cost} ${RESOURCE_NAMES[charm]}s: ${text.charAt(0).toLowerCase()}${text.slice(1)}${shift ? ` (${formatChance(shift.to)} instead of ${formatChance(shift.from)})` : ''}`).join('. ')}.</dd>
            </dl>
          </>
        )
      }}
    </QueryState>
  )
}
