import type { DrawnName } from '../art'
import { Drawn } from '../Drawn'
import { landIdOf, type LandId } from '../lands'

const MARKS: Record<LandId, { name: DrawnName; frames?: number }> = {
  drybell: { name: 'tool-bell', frames: 4 }, lanternmire: { name: 'tool-lamp-on' }, kiln: { name: 'tool-heat' }, vane: { name: 'tool-wind', frames: 5 }, stillwater: { name: 'tool-drop-on' },
}

// The instrument that shows how this island works
export const RuleMark = ({ islandId }: { islandId: string }) => <Drawn {...MARKS[landIdOf(islandId)]} className="rule-mark" />
