export interface Waiting { playerId: string; species: number[]; rating: number; since: number; metToday: ReadonlySet<string> }

const FIRST_GAP = 100;
const GAP_PER_SECOND = 10;
const REMATCH_AFTER_MS = 30_000;

// The longest wait chooses first, and settles for more over time
export function pairUp(waiting: Waiting[], now: number): [Waiting, Waiting][] {
  const queue = [...waiting].sort((a, b) => a.since - b.since);
  const pairs: [Waiting, Waiting][] = [];
  while (queue.length > 1) {
    const first = queue.shift()!;
    const waited = now - first.since;
    const gapTo = (other: Waiting) => Math.abs(other.rating - first.rating);
    const [rival] = queue
      .filter((other) => gapTo(other) <= FIRST_GAP + (waited / 1000) * GAP_PER_SECOND)
      .filter((other) => waited >= REMATCH_AFTER_MS || !(first.metToday.has(other.playerId) || other.metToday.has(first.playerId)))
      .sort((a, b) => gapTo(a) - gapTo(b));
    if (!rival) continue;
    queue.splice(queue.indexOf(rival), 1);
    pairs.push([first, rival]);
  }
  return pairs;
}
