import type { Spot } from '../../../stage/canvas'
import { KeyHint } from '../../../ui/KeyCap'

// Something small lies there. The scene paints it, this is where to touch
export const Glint = ({ at: [x, y], busy, onPress }: { at: Spot; busy: boolean; onPress: () => void }) => (
  <button type="button" className="find-glint" style={{ left: x, top: y }} disabled={busy} onClick={onPress} aria-label="Something glints there. Have a look" aria-keyshortcuts="l" data-testid="glint">
    <i aria-hidden /><KeyHint name="l" />
  </button>
)
