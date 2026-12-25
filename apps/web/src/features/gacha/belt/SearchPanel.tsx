import type { Balances, Charm, GachaState } from '@hollowtide/contracts'
import { resourceIcon } from '../../../lib/art'
import { CHARMS, RESOURCE_NAMES } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { LurePlate, SearchPlate } from './SearchPlate'

const Purse = ({ balances }: { balances: Balances }) => (
  <ul className="belt-purse" aria-label="What you carry">
    <li data-testid="draw-count"><Icon src={resourceIcon('draw')} />{balances.draw}<span> {balances.draw === 1 ? 'search' : 'searches'}</span></li>
    {CHARMS.map((charm) => <li key={charm}><Icon src={resourceIcon(charm)} />{balances[charm]}<span className="sr-only"> {RESOURCE_NAMES[charm]}</span></li>)}
  </ul>
)

interface Props { state: Pick<GachaState, 'balances' | 'lures' | 'waiting'>; onSearch: (lure: Charm | null) => void }

// Two ways to call somebody: listen, or scatter some bait
export const SearchPanel = ({ state: { balances, lures, waiting }, onSearch }: Props) => (
  <div className="search-panel" data-testid="empty-state">
    <div className="search-ways">
      <SearchPlate draws={balances.draw} waiting={waiting} onPress={() => onSearch(null)} />
      {!waiting && (
        <div className="lures" role="group" aria-label="Or scatter bait">
          <p className="lures-word">Or scatter bait</p>
          <div className="lure-plates">
            {lures.map((lure, i) => <LurePlate key={lure.charm} lure={lure} index={i} stock={balances[lure.charm]} onPress={() => onSearch(lure.charm)} />)}
          </div>
        </div>
      )}
    </div>
    <Purse balances={balances} />
  </div>
)
