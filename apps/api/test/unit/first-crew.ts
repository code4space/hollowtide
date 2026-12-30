import { speciesNamed } from '../../src/content/species.js';
import { unitSetup } from '../../src/engine/setup.js';
import { creatureStats } from '../../src/engine/stats.js';

export const newcomer = (name: string) => unitSetup(speciesNamed(name), 1, creatureStats(speciesNamed(name), 1, 1, 'even'), 1);
export const crewOf = (size: number, lead = 'Lampinch') => [lead, 'Quarrat', 'Dewmote'].slice(0, size).map(newcomer);
