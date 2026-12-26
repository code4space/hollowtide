export interface Hint {
  // Matches data-guide on the control
  key: string
  // Number of the step it belongs to
  at: number
  // Still useful after its step
  lasting?: boolean
  title: string
  text: string
}

// In the order they are given
export const HINTS: Hint[] = [
  { key: 'cove-pet', at: 3, title: 'Hold out a hand', text: 'Pet it, and watch what it thinks of you.' },
  { key: 'cove-feed', at: 3, title: 'Something to eat', text: 'Pick a treat. Everybody has a favourite, and nobody tells you which.' },
  { key: 'momentum', at: 5, lasting: true, title: 'Momentum is full', text: 'You can use an ultimate now. It is as loud as it looks.' },
  { key: 'draw', at: 6, title: 'Listen to the reeds', text: 'Spend a search, and see who steps out.' },
  { key: 'charm', at: 6, title: 'Ask it to stay', text: 'Lay down a bait, then touch each ring as it meets the glow. Every bait shows its chances.' },
  { key: 'claim', at: 8, title: 'Somebody is paying', text: 'You did this one already. Claim it, and the reward is yours.' },
]

export const hintsFor = (at: number, seen: readonly string[]) =>
  HINTS.filter(({ key, at: wanted, lasting = false }) => !seen.includes(key) && (wanted === at || (lasting && wanted < at)))
