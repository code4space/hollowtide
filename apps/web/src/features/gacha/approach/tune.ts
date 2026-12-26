// Halftones above the D that every sound of the glade is made in. All of them also lie in G major,
// the key of the harbour that plays below
const HIGH = 12
const SCALE = [0, 2, 4, 7, 9, 12] as const
// One small tune for each number of rings. The last note is home, and only a clean run gets there
const TUNES: Record<number, readonly number[]> = {
  1: [12], 2: [7, 12], 3: [4, 9, 12], 4: [0, 4, 9, 12], 5: [0, 4, 7, 9, 12],
  6: [0, 4, 7, 4, 9, 12], 7: [0, 4, 7, 2, 7, 9, 12], 8: [0, 4, 7, 4, 2, 7, 9, 12],
}
export const pitchOf = (halftones: number) => 2 ** (halftones / 12)

// Climbs with every Perfect in a row, and begins again after anything else
export function noteOf(streak: number, rings: number): number {
  const tune = TUNES[rings]
  if (tune && streak <= rings) return pitchOf(tune[streak - 1]!)
  return pitchOf(SCALE[Math.min(SCALE.length, streak) - 1]!)
}
export const isWhole = (streak: number, rings: number) => streak === rings
export const HOME = pitchOf(HIGH)
