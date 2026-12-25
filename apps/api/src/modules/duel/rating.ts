const STEP = 32;

// Elo: beating a stronger player moves more
export function ratingGain(winner: number, loser: number): number {
  const expected = 1 / (1 + 10 ** ((loser - winner) / 400));
  return Math.min(loser, Math.max(1, Math.round(STEP * (1 - expected))));
}
