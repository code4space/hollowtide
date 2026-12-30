import type { VowId, VowView } from '@hollowtide/contracts';
import { EVOLUTIONS, GREAT, type EvolutionPath } from './evolutions.js';
import { speciesNamed, type Species } from './species.js';

export const VOWS: Record<VowId, VowView> = {
  nobodyFalls: { id: 'nobodyFalls', name: 'Nobody Falls', text: 'Win, and nobody on your side goes down on the way' },
  ownHands: { id: 'ownHands', name: 'Its Own Hands', text: 'The last foe standing has to fall by its own hand' },
  everybodyWhole: { id: 'everybodyWhole', name: 'Everybody Whole', text: 'Win while your team still has more than half of all its HP' },
  swallowTheDark: { id: 'swallowTheDark', name: 'Swallow the Dark', text: 'It swallows 4 effects and lets them out again before you win' },
  letItRise: { id: 'letItRise', name: 'Let It Rise', text: 'Win in round 6 or later, and nobody on your side goes down' },
  eyesOnIt: { id: 'eyesOnIt', name: 'Eyes on It', text: 'All three foes have to be Marked when they fall' },
};
export const VOW_COUNTS = { swallowed: 4, rounds: 6, marked: 3, whole: 0.5 };

const BY_ROLE = { Tanker: 'nobodyFalls', Combat: 'ownHands', Support: 'everybodyWhole' } as const satisfies Record<Species['role'], VowId>;
const OWN_VOWS: Record<string, VowId> = { Nyumbra: 'swallowTheDark', Breadnought: 'letItRise', Telescopard: 'eyesOnIt' };

// Might scales its hits, bulk its HP
export interface TrialDef { into: Species; vow: VowId; level: number; beside: Species[]; might: number; bulk: number }
type Tuning = Partial<Pick<TrialDef, 'might' | 'bulk'>> & { beside: string[] };
// Long enough for the vow to matter
const BULK: Record<VowId, number> = { nobodyFalls: 1.9, ownHands: 1.7, everybodyWhole: 1.8, swallowTheDark: 5.5, letItRise: 5, eyesOnIt: 1.7 };

// Tuned with npm run sim:trials
const TUNING: Record<string, Tuning> = {
  Maelshield: { beside: ['Brinepup', 'Dewmote'], might: 2.55 },
  Buccanotter: { beside: ['Brinepup', 'Sporrow'], might: 2.36 },
  Forgehorn: { beside: ['Cinderkid', 'Quarrat'], might: 1.4 },
  Blazehart: { beside: ['Cinderkid', 'Kitelet'], might: 0.84 },
  Breadnought: { beside: [], might: 4.2 },
  Hedgerow: { beside: ['Thimbloom', 'Sporrow'], might: 3.41, bulk: 2.1 },
  Briarmour: { beside: ['Thimbloom', 'Threadle'], might: 3.07, bulk: 2.1 },
  Stormanta: { beside: ['Kitelet', 'Cumulamb'], might: 1.14 },
  Auroray: { beside: ['Kitelet', 'Yaklet'], might: 1.83 },
  Nyumbra: { beside: ['Nudibrat', 'Cinderkid'], might: 0.8 },
  Dolmenace: { beside: ['Cairnlet', 'Mopewing'], might: 3.21, bulk: 3 },
  Mosshenge: { beside: ['Cairnlet', 'Thimbloom'], might: 2.94, bulk: 2.4 },
  Thunderjack: { beside: ['Hopfuse', 'Kitelet'], might: 1.4 },
  Shortfuse: { beside: ['Hopfuse', 'Fizzard'], might: 1.52 },
  Scorpylon: { beside: ['Hopfuse', 'Nudibrat'], might: 2.12 },
  Rimeregent: { beside: ['Erminkle', 'Floeling'], might: 2.83 },
  Stoatiletto: { beside: ['Erminkle', 'Prismite'], might: 1.1 },
  Cobrrra: { beside: ['Yaklet', 'Threadle'], might: 1.14 },
  Nudibaron: { beside: ['Nudibrat', 'Dewmote'], might: 2.06 },
  Nudibastion: { beside: ['Nudibrat', 'Tonicat'], might: 1.95 },
  Fumigator: { beside: ['Cinderkid', 'Threadle'], might: 1.93 },
  Requimoth: { beside: ['Mopewing', 'Lurelet'], might: 2.75 },
  Lullamoth: { beside: ['Mopewing', 'Yaklet'], might: 3.1 },
  Telescopard: { beside: ['Lampinch', 'Kitelet'], might: 1.35 },
  Pharoclaw: { beside: ['Lampinch', 'Prismite'], might: 1.5 },
  Wreckluse: { beside: ['Lampinch', 'Nudibrat'], might: 2.04 },
};

function trialInto({ to }: EvolutionPath): [number, TrialDef] {
  const { beside, ...tuning } = TUNING[to.name]!;
  const vow = OWN_VOWS[to.name] ?? BY_ROLE[to.role];
  return [to.id, { into: to, vow, level: GREAT[to.tier as 6 | 7].level, beside: beside.map(speciesNamed), might: 1, bulk: BULK[vow], ...tuning }];
}
const trials = new Map(EVOLUTIONS.filter(({ great }) => great).map(trialInto));
export const TRIALS = [...trials.values()];
export const trialOf = (speciesId: number) => trials.get(speciesId);
