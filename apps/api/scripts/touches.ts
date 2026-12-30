import type { ApproachView, Press } from '@hollowtide/contracts';

// Milliseconds a touch is off, how late it is by habit, and how often a ring is slept through
export interface Hands { spread: number; late: number; sleeps: number }
export const HANDS: Record<string, Hands> = {
  beginner: { spread: 210, late: 45, sleeps: 0.12 },
  good: { spread: 135, late: 15, sleeps: 0.03 },
  practised: { spread: 60, late: 5, sleeps: 0 },
  flawless: { spread: 0, late: 0, sleeps: 0 },
};
// From a uniform dice to a bell
const bell = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
// Nobody is as sure of the end of a ring as of its beginning
const LETTING_GO = { spread: 1.2, late: 30 };

export function touchesOf({ rings }: ApproachView, { spread, late, sleeps }: Hands): Press[] {
  return rings.filter(({ decoy }) => !decoy && Math.random() >= sleeps).map(({ meets, hold }) => {
    const press = Math.max(0, meets + late + bell() * spread);
    if (hold === null) return press;
    const end = meets + hold + (spread ? LETTING_GO.late + late + bell() * spread * LETTING_GO.spread : 0);
    return [press, Math.max(press, end)];
  });
}

// Hands that are good, not perfect
export function touchesFor({ rings }: ApproachView, skill: number): Press[] {
  return rings.filter(({ decoy }) => !decoy).flatMap(({ meets, perfect, good, hold }): Press[] => {
    const luck = Math.random();
    if (luck >= 0.4 + skill * 0.5) return [];
    const began = luck < skill * 0.45 ? meets + (Math.random() - 0.5) * perfect : meets + (perfect + good) / 2;
    return [hold === null ? began : [began, meets + hold]];
  });
}
