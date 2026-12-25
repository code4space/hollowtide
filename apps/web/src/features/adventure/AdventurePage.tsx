import { useSearchParams } from 'react-router-dom'
import type { AdventureView } from '@hollowtide/contracts'
import { useGetActiveBattleQuery, useGetAdventureQuery } from '../../api/endpoints'
import { useBack } from '../../input'
import { uiIcon } from '../../lib/art'
import { Button } from '../../ui/Button'
import { Screen } from '../../ui/Screen'
import { QueryState } from '../../ui/states'
import { ResumeBattle } from '../battle/ResumeBattle'
import { ChartUnrolling } from './chart/ChartUnrolling'
import { SeaChart } from './chart/SeaChart'
import { IslandView } from './IslandView'
import { landOf } from './lands'

const CHART = 'chart'

// Expedition first, then the pick, then the only choice
function useShownIsland(view: AdventureView | undefined) {
  const [params, setParams] = useSearchParams()
  const open = view?.islands.filter(({ unlocked }) => unlocked) ?? []
  const wanted = params.get('island') ?? (open.length === 1 ? open[0]!.id : null)
  const id = view?.expedition?.islandId ?? wanted
  const island = open.find((each) => each.id === id) ?? null
  return { island, show: (islandId: string) => setParams({ island: islandId }) }
}

export default function AdventurePage() {
  const adventure = useGetAdventureQuery(undefined, { refetchOnMountOrArgChange: true })
  const battle = useGetActiveBattleQuery(undefined, { refetchOnMountOrArgChange: true }).data?.battle
  const { island, show } = useShownIsland(adventure.data)
  const expedition = adventure.data?.expedition ?? null
  const hasChart = island !== null && !expedition && (adventure.data?.islands.length ?? 0) > 1
  useBack(hasChart ? () => show(CHART) : null)

  return (
    <Screen title={island?.name ?? 'Sea chart'} testId="screen-adventure" track={island ? landOf(island.id).track : 'harbor'}>
      <QueryState query={adventure} skeleton={<ChartUnrolling />}>
        {(view) => island ? (
          <>
            {hasChart && (
              <Button tone="orange" className="to-chart" icon={uiIcon('compass')} onClick={() => show(CHART)} data-guide-below data-testid="open-chart">Sea chart</Button>
            )}
            <IslandView key={island.id} latest={{ island, expedition }} fighting={battle?.mode ?? null} />
          </>
        ) : (
          <>
            {battle && <ResumeBattle mode={battle.mode} />}
            <SeaChart islands={view.islands} onOpen={show} />
          </>
        )}
      </QueryState>
    </Screen>
  )
}
