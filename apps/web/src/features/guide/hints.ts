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
  { key: 'momentum', at: 4, lasting: true, title: 'Momentum is full', text: 'You can use an ultimate now. It is as loud as it looks.' },
  { key: 'turn-order', at: 4, lasting: true, title: 'Who goes next', text: 'This row is the order of turns. Whoever stands first is acting now.' },
  { key: 'weak', at: 4, lasting: true, title: 'A weak spot', text: 'It is weak to this element. That hurts more, and knocks a shield off its Guard.' },
  { key: 'guard', at: 4, lasting: true, title: 'Its Guard is going', text: 'Hits on a weak spot knock its shields off. With none left it breaks, and loses a turn.' },
  { key: 'draw', at: 5, title: 'Listen to the reeds', text: 'Spend a search, and see who steps out.' },
  { key: 'charm', at: 5, title: 'Ask it to stay', text: 'Lay down a bait, then touch each ring as it meets the glow. Every bait shows its chances.' },
  { key: 'claim', at: 6, title: 'Somebody is paying', text: 'You did this one already. Claim it, and the reward is yours.' },
]

export const hintsFor = (at: number, seen: readonly string[]) =>
  HINTS.filter(({ key, at: wanted, lasting = false }) => !seen.includes(key) && (wanted === at || (lasting && wanted < at)))
