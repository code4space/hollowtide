import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useGetDeepQuery, useGetPlayerQuery } from '../../api/endpoints'
import { Screen } from '../../ui/Screen'
import { EmptyState, QueryState } from '../../ui/states'
import { Divers } from './place/Divers'
import { RestingPlace } from './place/RestingPlace'
import { backTo, diveFrom, placeOf, restlessHere } from './sleepers'
import { useFromTop } from './useFromTop'

export default function SleeperPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const query = useGetDeepQuery(undefined, { refetchOnMountOrArgChange: true })
  const loadout = useGetPlayerQuery().data?.loadout ?? []
  const deep = query.data
  useFromTop(`${id} ${params.has('team')}`)
  const sleeper = deep?.sleepers.find((one) => one.id === id)

  if (!deep || !sleeper) return (
    <Screen title="The Undertow" testId="screen-sleeper" back="/deep" track="undertow">
      <QueryState query={query}>{() => <EmptyState title="Nothing by that name sleeps here"><Link className="btn btn-orange" to="/deep">Back up</Link></EmptyState>}</QueryState>
    </Screen>
  )
  const dive = diveFrom(params.get('team'), sleeper, restlessHere(deep, sleeper.id))
  if (dive) return (
    <Screen title={sleeper.name} testId="screen-divers" back={placeOf(sleeper.id)} scene="battle/undertow" track="undertow">
      <Divers deep={deep} sleeper={sleeper} dive={dive} loadout={loadout} />
    </Screen>
  )
  return (
    <Screen title={sleeper.name} hideTitle testId="screen-sleeper" back={backTo(sleeper.id)} scene={null} track="undertow">
      <RestingPlace deep={deep} sleeper={sleeper} />
    </Screen>
  )
}
