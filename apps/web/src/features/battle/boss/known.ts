import type { SleeperId } from '@hollowtide/contracts'

const KEY = 'hollowtide.sleepers'

function read(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(kept) ? kept.map(String) : []
  } catch {
    return []
  }
}

// Its whole entrance is for the first time
export const isNew = (id: SleeperId) => !read().includes(id)
export function rememberSleeper(id: SleeperId) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...new Set([...read(), id])]))
  } catch {
    // Then it wakes in full every time
  }
}
