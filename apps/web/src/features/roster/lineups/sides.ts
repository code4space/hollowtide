import type { LineupsView } from '@hollowtide/contracts'
import { strategyIcon, uiIcon } from '../../../lib/art'
import { useGetScoutQuery, type Outlook } from '../../../api/endpoints'
import { skipToken } from '@reduxjs/toolkit/query'
import type { Axes } from './axes'

// Anything that can be laid beside something else
export interface Choice { key: string; name: string; icon: string; ids: string[]; axes?: Axes }
export const OWN = 'own'

export const choicesOf = (view: LineupsView, team: string[]): Choice[] => [
  ...(team.length ? [{ key: OWN, name: 'Your team', icon: uiIcon('flag'), ids: team }] : []),
  ...view.lineups.map(({ strategy, name, members, axes }) => ({ key: strategy, name, icon: strategyIcon(strategy), ids: members.map(({ creatureId }) => creatureId), axes })),
  ...view.saved.map(({ slot, name, creatureIds }) => ({ key: `saved-${slot}`, name, icon: uiIcon('bookmark'), ids: creatureIds })),
]

// Ideas bring their shape, everything else has to be looked at
export function useShapeOf(choice: Choice | undefined, outlook: Outlook) {
  const asks = choice && !choice.axes && choice.ids.length > 0
  const { currentData, isError } = useGetScoutQuery(asks ? { team: choice.ids.join(), looks: '', ...outlook } : skipToken)
  return { axes: choice?.axes ?? currentData?.team.axes, waiting: Boolean(asks) && !currentData && !isError }
}

export const sameCrew = (one: readonly string[], other: readonly string[]) => [...one].sort().join() === [...other].sort().join()
