import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

// Filters live in the address, so a list can be reloaded and shared
export function useFilters() {
  const [params, setParams] = useSearchParams()
  const set = useCallback((changes: Record<string, string | undefined>) => setParams((before) => {
    const next = new URLSearchParams(before)
    // Another list starts at its first page
    if (!('page' in changes)) next.delete('page')
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    return next
  }, { replace: true }), [setParams])
  const read = (name: string) => params.get(name) ?? undefined
  const pick = <T extends string>(name: string, among: readonly T[], otherwise: T) => among.find((value) => value === params.get(name)) ?? otherwise
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1)
  return { read, pick, set, page, turnTo: (to: number) => set({ page: to > 1 ? String(to) : undefined }) }
}
