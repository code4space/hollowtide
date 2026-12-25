import type { ExpeditionView, IslandView } from '@hollowtide/contracts'

export interface Snapshot {
  expeditionId: string | null
  nodeId: string | null
  wind: string | null
  gauge: { label: string; value: number } | null
  seen: string[]
  blocked: string[]
}

export const snapshotOf = (island: IslandView, expedition: ExpeditionView | null): Snapshot => ({
  expeditionId: expedition?.id ?? null,
  nodeId: expedition?.nodeId ?? null,
  wind: expedition?.wind ?? null,
  gauge: expedition?.gauge ? { label: expedition.gauge.label, value: expedition.gauge.value } : null,
  seen: island.nodes.filter(({ kind }) => kind !== 'unknown').map(({ id }) => id),
  blocked: expedition?.blocked.map(({ nodeId }) => nodeId) ?? [],
})

export interface Changes { lines: string[]; revealed: string[]; windTurned: boolean }
export const NO_CHANGES: Changes = { lines: [], revealed: [], windTurned: false }

const places = (count: number) => (count === 1 ? '1 place' : `${count} places`)

export function changesBetween(before: Snapshot | undefined, after: Snapshot): Changes {
  if (!before) return NO_CHANGES
  const travelling = before.expeditionId !== null && before.expeditionId === after.expeditionId
  const revealed = after.seen.filter((id) => !before.seen.includes(id))
  const lines: string[] = []
  const windTurned = travelling && before.wind !== after.wind && after.wind !== null
  if (windTurned) lines.push(`The wind turned ${after.wind}.`)
  if (travelling && before.gauge && after.gauge && before.gauge.value !== after.gauge.value) {
    const rose = after.gauge.value > before.gauge.value
    lines.push(`${after.gauge.label} ${rose ? 'rose' : 'fell'} from ${before.gauge.value} to ${after.gauge.value}.`)
  }
  if (revealed.length) lines.push(`${places(revealed.length)} came into view.`)
  if (travelling) {
    const opened = before.blocked.filter((id) => !after.blocked.includes(id)).length
    const shut = after.blocked.filter((id) => !before.blocked.includes(id)).length
    if (opened) lines.push(`The way to ${places(opened)} opened.`)
    if (shut) lines.push(`The way to ${places(shut)} shut.`)
  }
  return { lines, revealed, windTurned }
}
