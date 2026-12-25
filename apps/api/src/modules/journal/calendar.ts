const DAY = 86_400_000;
const startOfDay = (at: Date) => Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate());
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);
const daysSinceMonday = (at: Date) => (at.getUTCDay() + 6) % 7;

// Index grows by one each period
export interface Period { id: string; endsAt: string; index: number }

// Days and weeks turn at midnight UTC, weeks on Monday
export function dayOf(at = new Date()): Period {
  const start = startOfDay(at);
  return { id: `day:${isoDay(start)}`, endsAt: new Date(start + DAY).toISOString(), index: start / DAY };
}
export function weekOf(at = new Date()): Period {
  const start = startOfDay(at) - daysSinceMonday(at) * DAY;
  return { id: `week:${isoDay(start)}`, endsAt: new Date(start + 7 * DAY).toISOString(), index: Math.floor(start / (7 * DAY)) };
}
export const startOfToday = () => new Date(startOfDay(new Date()));
export const dateBefore = (at: Date, days: number) => isoDay(startOfDay(at) - days * DAY);
