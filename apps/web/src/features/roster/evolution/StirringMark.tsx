import type { Stirring } from './needs'
import './mark.css'

// A curled wave: lit when an evolution is ready
export const StirringMark = ({ state }: { state: NonNullable<Stirring> }) => <span className="evo-mark" data-state={state} aria-hidden />
