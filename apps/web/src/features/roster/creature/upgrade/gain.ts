import type { GrowthView } from '@hollowtide/contracts'

const NUMBER = /-?\d+(?:\.\d+)?/

interface Counted { value: number; before: string; after: string; decimals: number }
// The one number in a text, with the words around it
export function countIn(text: string): Counted | null {
  const found = NUMBER.exec(text)
  if (!found) return null
  const [digits] = found
  return { value: Number(digits), before: text.slice(0, found.index), after: text.slice(found.index + digits.length), decimals: digits.split('.')[1]?.length ?? 0 }
}

// "+20%", or "New" where there was nothing yet
export function gainOf({ from, to }: Pick<GrowthView, 'from' | 'to'>): string | null {
  const [old, now] = [countIn(from), countIn(to)]
  if (!now) return from === to ? null : 'New'
  if (!old) return 'New'
  const gain = Number((now.value - old.value).toFixed(2))
  if (!gain) return null
  return `${gain > 0 ? '+' : '\u2212'}${Math.abs(gain)}${now.after.startsWith('%') ? '%' : ''}`
}

// What stands there on the way, share from 0 to 1
export function between(from: string, to: string, share: number): string {
  const [old, now] = [countIn(from), countIn(to)]
  if (share >= 1 || !now) return to
  if (!old) return from
  return `${now.before}${(old.value + (now.value - old.value) * share).toFixed(Math.max(old.decimals, now.decimals))}${now.after}`
}
