export const PERSON_METRES = 1.7

// The server writes "0.5 m, 6 kg"
export const metresOf = (size: string) => Number(/^([\d.,]+)\s*m\b/.exec(size)?.[1]?.replaceAll(',', '') ?? Number.NaN)

const SMALLEST = 5

// Heights in drawn pixels, the taller of the two fills the chart
export function heightsIn(room: number, metres: number) {
  const each = room / Math.max(PERSON_METRES, metres)
  return { person: Math.round(PERSON_METRES * each), kin: Math.max(SMALLEST, Math.round(metres * each)), metre: each }
}
