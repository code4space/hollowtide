// Columns of sheet.png, then those of life.png, as one row of numbers
export const SHEET_COLUMNS = 12
export const LIFE_COLUMNS = 14
export const CELL = 96

const life = (column: number) => SHEET_COLUMNS + column
export const F = {
  idle: [0, 1, 2, 3, 4, 5], blink: 6, windup: 7, strike: 8, follow: 9, cast: 10, hurt: 11,
  walk: [life(0), life(1), life(2), life(3)], asleep: life(4), inhale: life(5), sniff: life(6), chew: life(7), joy: life(8), glad: life(9),
  sad: life(10), rest: life(11), move: life(12), moveHigh: life(13),
} as const

export const isLife = (frame: number) => frame >= SHEET_COLUMNS
export const columnOf = (frame: number) => (isLife(frame) ? frame - SHEET_COLUMNS : frame)

const { idle, blink, windup, cast, hurt } = F
const STAND_INS = [idle[1], idle[2], idle[4], idle[5], blink, blink, idle[0], blink, cast, blink, hurt, idle[0], windup, cast]
// Until the second sheet has arrived
export const standIn = (frame: number) => (isLife(frame) ? STAND_INS[columnOf(frame)]! : frame)
