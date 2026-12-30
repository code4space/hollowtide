import type { OddsResponse, Tier } from '@hollowtide/contracts'
import { useGetOddsQuery } from '../../../api/endpoints'
import { resourceIcon } from '../../../lib/art'
import { CHARMS, formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { QueryState } from '../../../ui/states'
import { TierMark } from './TierMark'

const EXAMPLE: Tier = 6
const plus = (percent: number) => `x${1 + percent / 100}`

// One guest, one refusal, one good day
function Example({ catch: rows, charms, approach, trust, cap }: OddsResponse) {
  const row = rows.find(({ tier }) => tier === EXAMPLE)
  if (!row) return null
  const chance = Math.min(cap, row.base * charms.pearl.factor * approach.best * (1 + trust / 100))
  return (
    <p className="example">
      <TierMark tier={EXAMPLE} />
      <span>A tier {EXAMPLE} guest who has refused once, a Pearl Charm, every ring perfect: {formatChance(row.base)} x{charms.pearl.factor} x{approach.best} {plus(trust)} = <strong>{formatChance(Math.round(chance * 10) / 10)}</strong></span>
    </p>
  )
}

export function WhetherItStays() {
  const odds = useGetOddsQuery()
  return (
    <QueryState query={odds}>
      {(all) => (
        <>
          <p>
            Its kind sets a chance. The bait, your approach, trust, friends, company and family each multiply it. Every ring perfect is worth x{all.approach.best}, every ring missed x{all.approach.least}.
            The answer is drawn once, after your last ring, and the chance is told with it.
          </p>
          <Example {...all} />
          <table className="table stay-table">
            <thead>
              <tr>
                <th scope="col">Tier</th><th scope="col">Tries</th>
                {CHARMS.map((charm) => <th scope="col" key={charm}><Icon src={resourceIcon(charm)} size={32} label={RESOURCE_NAMES[charm]} /></th>)}
              </tr>
            </thead>
            <tbody>
              {all.catch.map(({ tier, attempts, chances }) => (
                <tr key={tier}>
                  <th scope="row"><TierMark tier={tier} /></th>
                  <td>{attempts}</td>
                  {CHARMS.map((charm) => {
                    const { least, best } = chances[charm]
                    return <td key={charm}>{least === best ? formatChance(best) : <><small>{formatChance(least)} to</small> {formatChance(best)}</>}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="rules">
            {CHARMS.map((charm) => <div key={charm} className="rules-pair"><dt>{RESOURCE_NAMES[charm]}</dt><dd>{all.charms[charm].text}.</dd></div>)}
            <dt>The Reed Hollow</dt><dd>Nobody is in a hurry there. Everybody stays for one more try than the table says.</dd>
            <dt>Trust</dt><dd>Each refusal adds {all.trust}% to the chance for as long as the guest stays. Somebody who comes back on a trail begins as if it had refused {all.trailTrust} times before.</dd>
            <dt>Friends</dt><dd>Every kind you have befriended adds {all.standing.perKind}%, up to {all.standing.upTo}%.</dd>
            <dt>Company</dt><dd>A lead Familiar that shares an element with the guest adds {all.company}%.</dd>
            <dt>Family</dt><dd>With somebody of its family in your crew, the chance is {all.kin.owned}% higher, and {all.kin.perRank}% more for each affinity rank of the closest one. Each of those ranks also makes the rings glow {all.kin.glowPerRank}% wider.</dd>
            <dt>The first mate</dt><dd>Touches every ring Good and none Perfect, for the same chances as yours.</dd>
            <dt>Newcomer&apos;s luck</dt><dd>Until you have befriended {all.newcomer.until} kinds, no chance is below {all.newcomer.least}%, and perfect touches make it at least {all.newcomer.best}%.</dd>
            <dt>The limit</dt><dd>No chance goes above {all.cap}%, except with a Moon Charm.</dd>
            <dt>After the last try</dt><dd>It leaves a trail, and pays a little dust for the walk home.</dd>
          </dl>
        </>
      )}
    </QueryState>
  )
}
