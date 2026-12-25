import type { ApproachView } from '@hollowtide/contracts';

// Hands that are good, not perfect
export function touchesFor({ rings }: ApproachView, skill: number): number[] {
  return rings.filter(({ decoy }) => !decoy).flatMap(({ meets, perfect, good }) => {
    const luck = Math.random();
    if (luck < skill * 0.45) return [meets + (Math.random() - 0.5) * perfect];
    return luck < 0.4 + skill * 0.5 ? [meets + (perfect + good) / 2] : [];
  });
}
