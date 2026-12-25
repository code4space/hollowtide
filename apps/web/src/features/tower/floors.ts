import type { TowerView } from '@hollowtide/contracts'

const AHEAD = 10

export type FloorKind = 'normal' | 'elite' | 'boss'
export const KIND_NAMES: Record<FloorKind, string> = { normal: 'Floor', elite: 'Elite floor', boss: 'Boss floor' }

export interface Storey {
  floor: number
  kind: FloorKind
  here: boolean
  below: boolean
  checkpoint: boolean
  note: 'Next elite' | 'Next boss' | null
  milestone: TowerView['milestones'][number] | null
}

// Top floor first, as drawn
export function storeysOf({ milestones, checkpoints, eliteEvery, bossEvery }: TowerView, current: number): Storey[] {
  const kindOf = (floor: number): FloorKind => (floor % bossEvery === 0 ? 'boss' : floor % eliteEvery === 0 ? 'elite' : 'normal')
  const goal = milestones.find(({ floor, reached }) => !reached && floor >= current)?.floor ?? current
  const top = Math.max(current + AHEAD, goal)
  const nextOf = (kind: FloorKind) => {
    for (let floor = current; floor <= top; floor++) if (kindOf(floor) === kind) return floor
    return null
  }
  const [elite, boss] = [nextOf('elite'), nextOf('boss')]
  return Array.from({ length: top }, (_, i) => top - i).map((floor) => ({
    floor, kind: kindOf(floor), here: floor === current, below: floor < current, checkpoint: checkpoints.includes(floor),
    note: floor === elite ? 'Next elite' : floor === boss ? 'Next boss' : null,
    milestone: milestones.find((each) => each.floor === floor) ?? null,
  }))
}

export const higherMilestones = ({ milestones }: TowerView, top: number) => milestones.filter(({ floor }) => floor > top)
