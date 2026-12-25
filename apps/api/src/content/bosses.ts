export type BossRuleId = 'tollingBell' | 'creepingSpores' | 'forgeCycle' | 'turningWind' | 'heldTide';
type Phase = 1 | 2;
type ByPhase = Record<Phase, number>;

export const PHASE_TWO_AT = 0.5;
// What the second phase costs the beast
export const CRACKED = { defence: 0.75, guard: 1 };
export const BELL = { damage: 0.2 };
export const SPORES = { targets: { 1: 1, 2: 2 } as ByPhase, damage: 0.08, poisoned: 0.1, drinks: 0.03 };
export const FORGE = { rounds: { 1: 2, 2: 1 } as ByPhase, molten: { deals: 1.25, takes: 1.35 }, tempered: { deals: 0.85, takes: 0.5 }, damage: 0.14 };
export const WIND = { rounds: 2, damage: 0.12, gust: 0.16 };
export const TIDE = { top: { 1: 6, 2: 4 } as ByPhase, rise: 2, damage: 0.28 };

const percent = (share: number) => `${Math.round(share * 100)}%`;

// The big move, announced one round ahead
export interface OmenText { name: string; every: ByPhase; draws: string; text: string; lands: string; stopped: string }
export const OMENS: Record<BossRuleId, OmenText> = {
  tollingBell: {
    name: 'The Great Toll', every: { 1: 3, 2: 2 }, draws: 'Tollgrim draws breath.', lands: 'The bell tolls. The sound hits your whole team!', stopped: 'The bell chokes on its own rope!',
    text: `Hits your team for ${percent(BELL.damage)} of max HP and Muffles it for a turn. Barriers absorb the damage`,
  },
  creepingSpores: {
    name: 'The Lily Opens', every: { 1: 4, 2: 3 }, draws: 'The lily begins to open.', lands: 'The lily opens, and drinks from the sick!', stopped: 'The lily snaps shut!',
    text: `Hits your team for ${percent(SPORES.damage)} of max HP, and for ${percent(SPORES.poisoned)} more whoever is poisoned. Murkmother heals from it`,
  },
  forgeCycle: {
    name: 'The Pour', every: { 1: 4, 2: 3 }, draws: 'Slagmaw tips its head back, full of glass.', lands: 'Molten glass pours over your team!', stopped: 'Slagmaw swallows its own fire!',
    text: `Hits your team for ${percent(FORGE.damage)} of max HP and burns it`,
  },
  turningWind: {
    name: 'The Long Gust', every: { 1: 4, 2: 3 }, draws: 'Vanegloria leans back into the wind.', lands: 'The long gust blows your barriers away!', stopped: 'Vanegloria spins the wrong way!',
    text: `Blows your barriers away, then hits your team for ${percent(WIND.gust)} of max HP`,
  },
  heldTide: {
    name: 'The Wave', every: { 1: 3, 2: 2 }, draws: 'The wave stands up.', lands: 'The held water breaks over your team!', stopped: 'The water sinks back, all of it!',
    text: `Breaks over your team for ${percent(TIDE.damage)} of max HP. Barriers absorb it`,
  },
};

interface BossText { name: string; describe: (phase: Phase) => string; phaseText: string; endText: string }
const every = (rounds: number) => (rounds === 1 ? 'every round' : `every ${rounds} rounds`);
const CANCEL = 'Breaking its Guard in time stops it. Burn and poison hurt it less.';

export const BOSS_RULES: Record<BossRuleId, BossText> = {
  tollingBell: {
    name: 'Tolling Bell', phaseText: 'The bell cracks. It swings faster, and its hide is thinner!', endText: 'The bell falls silent.',
    describe: (phase) => `The bell tolls ${every(OMENS.tollingBell.every[phase])} and hits your whole team for ${percent(BELL.damage)} of max HP. ${CANCEL}`,
  },
  creepingSpores: {
    name: 'Creeping Spores', phaseText: 'The lily tears, and the air turns green!', endText: 'The spores settle.',
    describe: (phase) => `Each round, spores poison your ${phase === 1 ? 'healthiest member' : 'two healthiest members'}, and Murkmother heals from every poison tick. Its lily opens ${every(OMENS.creepingSpores.every[phase] + 1)}. ${CANCEL}`,
  },
  forgeCycle: {
    name: 'Forge Cycle', phaseText: 'A plate falls off. The furnace cycles faster!', endText: 'The furnace goes cold.',
    describe: (phase) => `Slagmaw changes ${every(FORGE.rounds[phase])}. Molten: it hits harder and takes ${percent(FORGE.molten.takes - 1)} more damage. Tempered: it takes half damage. It pours molten glass from time to time. ${CANCEL}`,
  },
  turningWind: {
    name: 'Turning Wind', phaseText: 'A copper feather comes loose. The wind screams!', endText: 'The wind drops.',
    describe: (phase) => `The wind turns every ${WIND.rounds} rounds. In a headwind the slowest act first.${phase === 2 ? ` Your last member to act each round takes ${percent(WIND.damage)} of max HP.` : ''} Now and then a long gust hits everyone. ${CANCEL}`,
  },
  heldTide: {
    name: 'The Held Tide', phaseText: 'The wall leans. The water climbs faster!', endText: 'The water lets go, slowly.',
    describe: (phase) => `The water rises ${TIDE.rise} each round. At ${TIDE.top[phase]} it breaks over your team for ${percent(TIDE.damage)} of max HP. The first weakness hit each round pushes it back 1, and breaking its Guard empties it.`,
  },
};
