export type Seats = ReadonlyMap<string, number>

// The one in front takes seat 0, everybody else stays where they were
export function seated(guests: readonly string[], front: string | null, before: Seats): Seats {
  const kept = new Map(guests.flatMap((id) => {
    const seat = before.get(id)
    return id !== front && seat ? [[id, seat] as const] : []
  }))
  const taken = new Set(kept.values())
  let free = 1
  return new Map(guests.map((id) => {
    if (id === front) return [id, 0] as const
    const seat = kept.get(id)
    if (seat) return [id, seat] as const
    while (taken.has(free)) free++
    taken.add(free)
    return [id, free] as const
  }))
}

export const sameSeats = (a: Seats, b: Seats) => a.size === b.size && [...a].every(([id, seat]) => b.get(id) === seat)
