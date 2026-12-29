import type { GrowthView } from '@hollowtide/contracts'

const NUMBERS = /-?\d+(?:\.\d+)?/g
const NOTHING = /^none$/i

type Change = Pick<GrowthView, 'from' | 'to'>
interface Counted { value: number; before: string; after: string; decimals: number }
// Every number in a text, each with the words around it
export const countsIn = (text: string): Counted[] => [...text.matchAll(NUMBERS)].map(({ 0: digits, index }) => ({
  value: Number(digits), before: text.slice(0, index), after: text.slice(index + digits.length), decimals: digits.split('.')[1]?.length ?? 0,
}))

// "2 x 120%" holds two numbers, one of them grows
function grownIn({ from, to }: Change): [old: Counted, now: Counted] | null {
  const [old, now] = [countsIn(from), countsIn(to)]
  const at = old.length === now.length ? old.findIndex(({ value }, index) => value !== now[index]!.value) : -1
  return at < 0 ? null : [old[at]!, now[at]!]
}

// "+20%", or "New" where there was nothing yet
export function gainOf(change: Change): string | null {
  if (NOTHING.test(change.from)) return 'New'
  const grown = grownIn(change)
  if (!grown) return null
  const [old, now] = grown
  const gain = Number((now.value - old.value).toFixed(2))
  return `${gain > 0 ? '+' : '\u2212'}${Math.abs(gain)}${now.after.startsWith('%') ? '%' : ''}`
}

// What stands there on the way, share from 0 to 1
export function between(from: string, to: string, share: number): string {
  if (share >= 1) return to
  const grown = grownIn({ from, to })
  if (!grown) return from
  const [old, now] = grown
  return `${now.before}${(old.value + (now.value - old.value) * share).toFixed(Math.max(old.decimals, now.decimals))}${now.after}`
}
