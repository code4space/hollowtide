import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CareAct, CreatureView, PlayerView, Treat } from '@hollowtide/contracts'
import { useCareMutation, useGetCompanionQuery, useGetCoveQuery, useGetPlayerQuery, useLookAtLandmarkMutation } from '../../api/endpoints'
import { FOODS, GIFTS, RESOURCE_NAMES } from '../../lib/game'
import { Button } from '../../ui/Button'
import { CreatureImage } from '../../ui/CreatureImage'
import { Screen } from '../../ui/Screen'
import { ErrorAlert, QueryState } from '../../ui/states'
import './cove.css'

const LANDMARKS = [
  { id: 'boat', name: 'The stranded boat' },
  { id: 'bell', name: 'A bell in the sand' },
  { id: 'prints', name: 'A row of prints' },
  { id: 'bottle', name: 'A bottle' },
]
const COMPANY: { act: CareAct; label: string }[] = [{ act: 'play', label: 'Play' }, { act: 'talk', label: 'Talk' }, { act: 'rest', label: 'Rest' }]

function Beach() {
  const [look, { data, error, isLoading }] = useLookAtLandmarkMutation()
  return (
    <section className="pixel panel" aria-labelledby="cove-beach">
      <h2 id="cove-beach">On the beach</h2>
      <div className="row">
        {LANDMARKS.map(({ id, name }) => (
          <Button key={id} disabled={isLoading} onClick={() => void look(id)} data-testid={`landmark-${id}`}>{name}</Button>
        ))}
      </div>
      <p role="status" className="cove-says">{data?.text ?? 'The tide has gone out, and left things lying about.'}</p>
      <ErrorAlert error={error} />
    </section>
  )
}

const Strangers = () => (
  <section className="pixel panel" aria-labelledby="cove-three">
    <h2 id="cove-three">Somebody there</h2>
    <p>Three driftkin, a little way off. All three are looking at you.</p>
    <Link className="btn btn-yellow" to="/starter" data-focus-first data-testid="cove-starter">Go up to them</Link>
  </section>
)

function Partner({ creature, player: { balances, journey } }: { creature: CreatureView; player: PlayerView }) {
  const { id, species } = creature
  const companion = useGetCompanionQuery(id)
  const [care, { data, error, isLoading }] = useCareMutation()
  const closer = journey.open.includes('bonds')
  const give = (act: CareAct, item?: Treat) => void care({ id, act, item })
  const foods = FOODS.filter((food) => balances[food] > 0)
  const gifts = GIFTS.filter((gift) => balances[gift] > 0)

  return (
    <section className="pixel panel cove-partner" aria-labelledby="cove-partner">
      <CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} size="portrait" />
      <div className="stack">
        <h2 id="cove-partner">{species.name}</h2>
        <QueryState query={companion}>
          {({ says, moodText, wishes, creature: { bond } }) => (
            <>
              <p role="status" className="cove-says" data-testid="care-says">{data?.text ?? says}</p>
              <p className="muted">{moodText}. {bond.rankName}, affinity {bond.affinity}{bond.next !== null && ` of ${bond.next}`}.</p>
              {wishes.length > 0 && <ul className="cove-wishes">{wishes.map(({ act, hint, granted }) => <li key={act} data-granted={granted}>{hint}</li>)}</ul>}
            </>
          )}
        </QueryState>
        <div className="row">
          <Button tone="green" disabled={isLoading} onClick={() => give('pet')} data-guide="cove-pet" data-testid="care-pet">Pet</Button>
          {COMPANY.map(({ act, label }) => <Button key={act} disabled={isLoading} onClick={() => give(act)} data-testid={`care-${act}`}>{label}</Button>)}
          {closer && <Button disabled={isLoading} onClick={() => give('practise')} data-testid="care-practise">Practise</Button>}
        </div>
        <div className="row" data-guide={foods.length > 0 ? 'cove-feed' : undefined}>
          {foods.map((food) => <Button key={food} size="small" disabled={isLoading} onClick={() => give('feed', food)} data-testid={`feed-${food}`}>{RESOURCE_NAMES[food]} x{balances[food]}</Button>)}
          {closer && gifts.map((gift) => <Button key={gift} size="small" tone="purple" disabled={isLoading} onClick={() => give('gift', gift)} data-testid={`gift-${gift}`}>{RESOURCE_NAMES[gift]} x{balances[gift]}</Button>)}
        </div>
        <ErrorAlert error={error} />
      </div>
    </section>
  )
}

function Crew({ player }: { player: PlayerView }) {
  const cove = useGetCoveQuery()
  const [chosen, setChosen] = useState<string | null>(null)
  return (
    <QueryState query={cove}>
      {({ crew }) => {
        const partner = crew.find(({ id }) => id === chosen) ?? crew[0]
        if (!partner) return null
        return (
          <>
            {crew.length > 1 && (
              <div className="row" role="group" aria-label="Who to look after">
                {crew.map(({ id, species }) => <Button key={id} tone="dark" size="small" aria-pressed={id === partner.id} onClick={() => setChosen(id)}>{species.name}</Button>)}
              </div>
            )}
            <Partner key={partner.id} creature={partner} player={player} />
          </>
        )
      }}
    </QueryState>
  )
}

// Stands in until the real Cove arrives
export default function CovePage() {
  const player = useGetPlayerQuery()
  return (
    <Screen title="The Cove" testId="screen-cove" back={player.data?.journey.open.includes('harbour') ? '/' : null}>
      <QueryState query={player}>
        {(data) => (
          <>
            {data.needsStarter && data.journey.open.includes('starter') && <Strangers />}
            {!data.needsStarter && <Crew player={data} />}
            <Beach />
          </>
        )}
      </QueryState>
    </Screen>
  )
}
