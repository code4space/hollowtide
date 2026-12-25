const KEY = 'almanac-seals'

function read(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(kept) ? kept.filter((one): one is string => typeof one === 'string') : []
  } catch {
    return []
  }
}

export const isBroken = (seal: string) => read().includes(seal)
export const keepBroken = (seal: string) => localStorage.setItem(KEY, JSON.stringify([...new Set([...read(), seal])]))
