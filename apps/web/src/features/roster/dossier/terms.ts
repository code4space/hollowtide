export interface Term { id: string; name: string; text: string; words: string }

// Words of the game that a newcomer cannot know. Same wording as in battle
const TERMS: readonly Term[] = [
  { id: 'guard', name: 'Guard', words: 'Guard', text: 'The row of shields over somebody. Every hit on a weak spot takes one off. At zero it is Broken.' },
  { id: 'broken', name: 'Broken', words: 'Broken|Reeling', text: 'Its Guard is gone. It reels, loses its next turn and takes more damage.' },
  { id: 'chain', name: 'Chain', words: 'Chain', text: 'When teammates hit the same foe with abilities in one round, each hits harder than the last.' },
  { id: 'setUp', name: 'Set Up', words: 'Set Up', text: 'One of the team leaves a status or a mark, and another makes use of it.' },
  { id: 'momentum', name: 'Momentum', words: '[Mm]omentum|[Ff]ull wave', text: 'The wave of your team. It fills with every blow, and when it is full, at 100, somebody may use their ultimate.' },
  { id: 'weakSpot', name: 'Weak spot', words: '[Ww]eak spot|[Ww]eakness(?: hits?)?', text: 'An element that hurts somebody more than others do. It also chips away Guard.' },
  { id: 'critical', name: 'Critical hit', words: '[Cc]ritical(?: hits?| chance)?', text: 'A lucky hit that lands much harder than a normal one.' },
  { id: 'barrier', name: 'Barrier', words: '[Bb]arriers?', text: 'Takes the damage in place of health until it is used up.' },
  { id: 'burn', name: 'Burn', words: '[Bb]urn(?:s|ed|ing)?', text: 'A status. It loses HP every turn, and a hit with the right element sets off more.' },
  { id: 'poison', name: 'Poison', words: '[Pp]oison(?:s|ed)?', text: 'A status. It loses HP every turn, and a hit with the right element sets off more.' },
  { id: 'chill', name: 'Chill', words: '[Cc]hill(?:s|ed)?', text: 'A status. It is slower while it lasts, and a hit with the right element sets off more.' },
  { id: 'shock', name: 'Shock', words: '[Ss]hock(?:s|ed)?', text: 'A status. It may lose a turn, and a hit with the right element sets off more.' },
  { id: 'sleep', name: 'Sleep', words: '[Ss]leep|[Aa]sleep', text: 'A status. It cannot act until it wakes, and a hit with the right element sets off more.' },
  { id: 'marked', name: 'Marked', words: 'Mark(?:s|ed)?', text: 'Takes more damage from every hit, and can neither slip nor hide from you.' },
  { id: 'withered', name: 'Withered', words: 'Withered', text: 'Healing gives it back only half as much.' },
  { id: 'smitten', name: 'Smitten', words: 'Smitten', text: 'Charmed. It hits whoever charmed it more softly.' },
  { id: 'weather', name: 'Weather', words: '[Ww]eather', text: 'Lies over the whole field for a few rounds. Two elements hit harder in it, yours and theirs.' },
]
const FINDER = new RegExp(`\\b(?:${TERMS.map(({ words }) => `(${words})`).join('|')})\\b`, 'g')

export type Piece = string | { term: Term; word: string }

// Marks each term once, where it comes up first
export function piecesOf(text: string): Piece[] {
  const pieces: Piece[] = []
  const met = new Set<Term>()
  let from = 0
  for (const match of text.matchAll(FINDER)) {
    const term = TERMS[match.slice(1).findIndex((word) => word !== undefined)]!
    if (met.has(term)) continue
    met.add(term)
    if (match.index > from) pieces.push(text.slice(from, match.index))
    pieces.push({ term, word: match[0] })
    from = match.index + match[0].length
  }
  if (from < text.length) pieces.push(text.slice(from))
  return pieces
}
