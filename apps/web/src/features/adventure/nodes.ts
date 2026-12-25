import type { ExpeditionView, IslandNodeView, NodeKind } from '@hollowtide/contracts'

export const KIND_NAMES: Record<NodeKind, string> = {
  battle: 'Wild fight', rival: 'Rival', elite: 'Elite fight', event: 'Discovery', camp: 'Camp', hidden: 'Hidden path', warden: 'Warden',
  lamp: 'Lamp', spring: 'Cool spring', vane: 'Wind vane', seal: 'Tide seal', unknown: 'Unknown place',
}
const RISKY_GAP = 3
const TIRED_BELOW = 50
type Walker = { level: number; health: number }
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

// Null when the fight looks fair
export function warningFor(node: IslandNodeView, team: Walker[]): string | null {
  const fit = team.filter(({ health }) => health > 0)
  if (node.level === null || !fit.length) return null
  if (node.level - average(fit.map(({ level }) => level)) >= RISKY_GAP) return `Your team is well below level ${node.level}. This will be a hard fight.`
  if (average(team.map(({ health }) => health)) < TIRED_BELOW) return 'Your team is worn out. Rest at a camp before this fight if you can.'
  return null
}

export const actionFor = (node: IslandNodeView) => (node.level !== null ? 'Fight' : node.kind === 'camp' ? 'Rest here' : 'Explore')

export type NodeState = 'here' | 'open' | 'blocked' | 'cleared' | 'far'
export function stateOf(node: IslandNodeView, expedition: ExpeditionView | null): NodeState {
  if (expedition?.nodeId === node.id) return 'here'
  if (expedition?.blocked.some(({ nodeId }) => nodeId === node.id)) return 'blocked'
  if (expedition?.moves.includes(node.id)) return 'open'
  return node.cleared ? 'cleared' : 'far'
}

export const STATE_TEXT: Record<NodeState, string> = {
  here: 'you are here', open: 'you can go here', blocked: 'the way is shut', cleared: 'cleared', far: 'not reached yet',
}

// Steps along open paths, null while the way is unknown
export function stepsTo(nodes: IslandNodeView[], from: string, kind: NodeKind): number | null {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  let edge = byId.has(from) ? [from] : []
  const seen = new Set(edge)
  for (let steps = 0; edge.length; steps++) {
    if (edge.some((id) => byId.get(id)!.kind === kind)) return steps
    edge = edge.flatMap((id) => byId.get(id)!.exits).filter((id) => byId.has(id) && !seen.has(id) && seen.add(id))
  }
  return null
}
