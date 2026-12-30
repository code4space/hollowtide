export type Random = () => number

// Small seeded source, the same story for the same seed
export function seeded(seed: number): Random {
  let state = seed | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const seedOf = (text: string) => [...text].reduce((h, letter) => Math.imul(h ^ letter.charCodeAt(0), 16777619), 2166136261) >>> 0
export const oneOf = <T>(random: Random, items: readonly T[]): T => items[Math.min(items.length - 1, Math.floor(random() * items.length))]!
