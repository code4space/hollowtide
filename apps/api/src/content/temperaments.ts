import type { Stats, TemperamentId } from '@hollowtide/contracts';

export interface Temperament { name: string; up: keyof Stats | null; down: keyof Stats | null }

export const TEMPERAMENTS: Record<TemperamentId, Temperament> = {
  even: { name: 'Even', up: null, down: null },
  fierce: { name: 'Fierce', up: 'atk', down: 'def' },
  stout: { name: 'Stout', up: 'def', down: 'spd' },
  fleet: { name: 'Fleet', up: 'spd', down: 'hp' },
  hale: { name: 'Hale', up: 'hp', down: 'atk' },
  sly: { name: 'Sly', up: 'spd', down: 'def' },
  stern: { name: 'Stern', up: 'def', down: 'atk' },
  wild: { name: 'Wild', up: 'atk', down: 'hp' },
};
export const TEMPERAMENT_IDS = Object.keys(TEMPERAMENTS) as TemperamentId[];
