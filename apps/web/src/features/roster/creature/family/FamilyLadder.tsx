import type { MasteryView } from '@hollowtide/contracts'
import { masteryIcon, treasureIcon } from '../../../../lib/art'
import { Bar } from '../../../../ui/Bar'
import { Icon } from '../../../../ui/Icon'
import { Rungs } from '../upgrade/Rungs'
import './family.css'

const echoes = (count: number) => `${count} ${count === 1 ? 'echo' : 'echoes'}`

function Next({ earned, next, gifts }: MasteryView) {
  if (next === null) return <p className="roost-family-line"><b>You know this family by heart.</b> Echoes still pay for ranks and great changes.</p>
  const coming = gifts.find(({ reached }) => !reached)
  const from = gifts.findLast(({ reached }) => reached)?.at ?? 0
  return (
    <div className="roost-family-next">
      <p><b>{echoes(next - earned)} more</b> until {coming?.name ?? 'the next crest'}</p>
      <Bar label="Echoes until the next crest" value={earned - from} max={next - from} color="var(--c-plum)" />
    </div>
  )
}

// Five crests for a family, and what each of them does
export function FamilyLadder({ family }: { family: MasteryView }) {
  const { rank, name, gifts, earned, sources } = family
  const coming = gifts.find(({ reached }) => !reached)?.rank
  return (
    <div className="roost-family" data-testid="family">
      <header className="roost-family-head">
        <Icon src={masteryIcon(rank)} size={72} />
        <div>
          <h3>{name}</h3>
          <p className="roost-family-line">The better you know this family, the more it gives to everybody in it.</p>
          <dl className="roost-family-counts">
            <div><dt>Echoes to spend</dt><dd data-testid="family-echoes"><Icon src={treasureIcon('echoes')} />{family.echoes}</dd></div>
            <div><dt>Heard in all</dt><dd data-testid="family-earned">{earned}</dd></div>
          </dl>
        </div>
      </header>
      <Next {...family} />
      <Rungs
        label="What a family gives"
        rungs={gifts.map((gift) => ({ ...gift, key: gift.rank, icon: masteryIcon(gift.rank), at: `At ${gift.at}`, next: gift.rank === coming }))}
      />
      <p className="roost-family-line">Spending echoes never costs you a crest. Only what you heard in all counts here.</p>
      <section className="roost-family-sources">
        <h3>Where echoes come from</h3>
        <ul>{sources.map((source) => <li key={source}><Icon src={treasureIcon('echoes')} />{source}</li>)}</ul>
      </section>
    </div>
  )
}
