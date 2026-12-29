import type { Balances, EvolutionNeedView } from '@hollowtide/contracts'
import { resourceIcon } from '../../../lib/art'
import { Bar } from '../../../ui/Bar'
import { Icon } from '../../../ui/Icon'
import { knotOf, ownedOf, type KnotState } from './needs'

const SPOKEN: Record<KnotState, string> = { tied: 'Done: ', loose: 'Still to do: ', sketch: 'A hint: ' }

function Knot({ need, balances }: { need: EvolutionNeedView; balances: Balances | undefined }) {
  const state = knotOf(need)
  const { text, cost, progress, target } = need
  const counts = state === 'loose' && target > 1
  return (
    <li data-knot={state}>
      <span className="evo-knot" aria-hidden />
      <div>
        <p><span className="sr-only">{SPOKEN[state]}</span>{text}</p>
        {counts && (
          <div className="evo-knot-count">
            <Bar label={text} value={progress} max={target} size="small" ticks={0} />
            <span>{progress} of {target}</span>
          </div>
        )}
        {cost && <p className="evo-knot-owned">{cost !== 'echoes' && <Icon src={resourceIcon(cost)} />} You have {ownedOf(need, balances)}</p>}
      </div>
    </li>
  )
}

// What a path asks for, one knot each
export const Knots = ({ needs, balances }: { needs: readonly EvolutionNeedView[]; balances: Balances | undefined }) => (
  <ul className="evo-knots" aria-label="What it needs">
    {needs.map((need, index) => <Knot key={`${need.kind}-${index}`} need={need} balances={balances} />)}
  </ul>
)
