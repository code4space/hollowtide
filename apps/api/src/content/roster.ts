import type { Element, Role, SpeciesSource, Stats, Tier } from '@hollowtide/contracts';

// A kit is named after the youngest form that has it
export type KitId =
  | 'brinepup' | 'buccanotter' | 'dewmote' | 'strandelope' | 'cinderkid' | 'blazehart' | 'kettlewren' | 'kilnadillo'
  | 'thimbloom' | 'briarmour' | 'sporrow' | 'mangrave' | 'kitelet' | 'auroray' | 'cumulamb' | 'bellowhale'
  | 'cairnlet' | 'mosshenge' | 'quarrat' | 'amethowl' | 'hopfuse' | 'shortfuse' | 'filabee' | 'coilossus'
  | 'erminkle' | 'stoatiletto' | 'yaklet' | 'borealynx' | 'nudibrat' | 'nudibastion' | 'tonicat' | 'bogre'
  | 'mopewing' | 'lullamoth' | 'lurelet' | 'hollowulf' | 'lampinch' | 'wreckluse' | 'prismite' | 'halcyora'
  | 'cupidkodok' | 'tboy' | 'nyaminyut' | 'nyamelody' | 'snuffox' | 'floeling' | 'fizzard' | 'threadle'
  | 'trumpetal' | 'parasquall' | 'glasshush' | 'tumbleslate'
  | 'inkeeper' | 'insomnolotl' | 'pufferglass' | 'reelectric' | 'tortock'
  | 'nyumbra' | 'crumbino' | 'chimlet' | 'capybarrow' | 'aspicle' | 'egretful' | 'hibernaut' | 'chinchillow' | 'stingalong' | 'monocalf' | 'dragonflute'
  | 'astrolabrador' | 'waddlet' | 'jouley'
  | 'tollgrim' | 'murkmother' | 'slagmaw' | 'vanegloria' | 'thalassar'
  | 'harrowhull' | 'axolullaby' | 'fugurnace' | 'tempesteel' | 'horologgerhead';
export interface RosterEntry {
  id: number; name: string; elements: Element[]; role: Role; tier: Tier; base: Stats; kit: KitId;
  evolvesTo: number[]; evolvesFrom: number | null; source: SpeciesSource;
  // The last form of a line that grows
  grown: boolean;
  // Counts the steps from the youngest form
  stage: { at: number; of: number };
}

type Spread = [hp: number, atk: number, def: number, spd: number];
type Stage = [name: string, tier: Tier, elements: Element[]];

const BUDGET: Record<Tier, number> = { 1: 185, 2: 210, 3: 250, 4: 285, 5: 320, 6: 355, 7: 390, 8: 430 };
const SPREAD: Record<Role, Spread> = { Tanker: [30, 23, 31, 16], Combat: [22, 31, 19, 28], Support: [30, 24, 22, 24] };

const spreadStats = (tier: Tier, [hp, atk, def, spd]: Spread): Stats => {
  const share = (weight: number) => Math.round((BUDGET[tier] * weight) / 100);
  return { hp: share(hp), atk: share(atk), def: share(def), spd: share(spd) };
};

// Ids: element block, then the order inside it
function line(first: number, role: Role, stages: Stage[], spread = SPREAD[role]): RosterEntry[] {
  const kit = stages[0]![0].toLowerCase() as KitId;
  return stages.map(([name, tier, elements], i) => ({
    id: first + i, name, elements, role, tier, base: spreadStats(tier, spread), kit,
    evolvesTo: [], evolvesFrom: i ? first + i - 1 : null, source: 'wild',
    grown: i > 0 && i + 1 === stages.length, stage: { at: 1, of: 1 },
  }));
}
// A second way to grow, with a kit of its own
const branch = (id: number, evolvesFrom: number, role: Role, stage: Stage, spread: Spread): RosterEntry[] =>
  line(id, role, [stage], spread).map((entry) => ({ ...entry, evolvesFrom, source: 'branch' }));
const warden = (id: number, name: string, elements: Element[], role: Role, spread: Spread): RosterEntry[] =>
  line(id, role, [[name, 7, elements]], spread).map((entry) => ({ ...entry, source: 'warden' }));

// A great beast, and the parts of it that fight on their own
const sleeper = (id: number, name: string, elements: Element[], role: Role, spread: Spread): RosterEntry[] =>
  line(id, role, [[name, 8, elements]], spread).map((entry) => ({ ...entry, source: 'sleeper' }));
const part = (id: number, name: string, of: KitId, elements: Element[], role: Role, spread: Spread): RosterEntry[] =>
  line(id, role, [[name, 7, elements]], spread).map((entry) => ({ ...entry, kit: of, source: 'part' }));

// Earned by a story, never drawn and never met as a foe
const earned = (...entries: Parameters<typeof line>): RosterEntry[] => line(...entries).map((entry) => ({ ...entry, source: 'mission' }));

const ENTRIES: RosterEntry[] = [
  ...line(2101, 'Tanker', [['Brinepup', 2, ['tide']], ['Brinehelm', 4, ['tide']], ['Maelshield', 6, ['tide', 'stone']]]),
  ...line(2104, 'Support', [['Dewmote', 1, ['tide']], ['Medusong', 3, ['tide', 'lumen']]], [35, 18, 25, 22]),
  ...line(2106, 'Combat', [['Strandelope', 7, ['tide', 'bloom']]], [23, 31, 17, 29]),
  ...branch(2107, 2102, 'Combat', ['Buccanotter', 6, ['tide', 'gale']], [22, 30, 17, 31]),
  ...earned(2111, 'Support', [['Cupidkodok', 7, ['tide', 'lumen']]]),
  ...earned(2112, 'Combat', [['TBoy', 3, ['tide', 'spark']], ['Buoyant', 5, ['tide', 'spark']]]),
  ...earned(2115, 'Support', [['Inkeeper', 5, ['tide', 'ember']]]),
  ...line(2121, 'Tanker', [['Hibernaut', 7, ['tide', 'frost']]], [37, 22, 30, 11]),
  ...line(2123, 'Combat', [['Waddlet', 1, ['tide']], ['Mallardroit', 3, ['tide', 'gale']]], [24, 31, 18, 27]),

  ...line(2201, 'Combat', [['Cinderkid', 2, ['ember']], ['Slagbuck', 4, ['ember']], ['Forgehorn', 6, ['ember', 'stone']]], [24, 34, 20, 22]),
  ...line(2204, 'Support', [['Kettlewren', 3, ['ember', 'gale']], ['Samovulture', 5, ['ember', 'gale']]], [31, 24, 20, 25]),
  ...line(2206, 'Tanker', [['Kilnadillo', 5, ['ember', 'stone']]], [28, 19, 38, 15]),
  ...branch(2207, 2202, 'Combat', ['Blazehart', 6, ['ember', 'gale']], [20, 31, 16, 33]),
  ...line(2211, 'Combat', [['Snuffox', 3, ['ember', 'gloom']], ['Vixtinguish', 5, ['ember', 'gloom']]]),
  ...earned(2215, 'Tanker', [['Pufferglass', 6, ['ember', 'frost']]], [35, 21, 29, 15]),
  ...line(2221, 'Tanker', [['Crumbino', 4, ['ember', 'bloom']], ['Breadnought', 7, ['ember', 'bloom']]], [34, 23, 29, 14]),

  ...line(2301, 'Support', [['Thimbloom', 2, ['bloom']], ['Brambloom', 4, ['bloom']], ['Hedgerow', 6, ['bloom', 'lumen']]], [34, 19, 27, 20]),
  ...line(2304, 'Combat', [['Sporrow', 1, ['bloom']], ['Toadstork', 3, ['bloom', 'venom']]], [23, 32, 20, 25]),
  ...line(2306, 'Tanker', [['Mangrave', 8, ['bloom', 'gloom']]], [36, 20, 31, 13]),
  ...branch(2307, 2302, 'Tanker', ['Briarmour', 6, ['bloom', 'venom']], [30, 18, 38, 14]),
  ...line(2311, 'Support', [['Trumpetal', 3, ['bloom', 'spark']], ['Elephanfare', 5, ['bloom', 'spark']]]),
  ...line(2314, 'Tanker', [['Glasshush', 6, ['bloom', 'frost']]]),
  ...earned(2316, 'Support', [['Tortock', 8, ['bloom', 'gale']]], [31, 22, 27, 20]),
  ...line(2321, 'Support', [['Capybarrow', 6, ['bloom', 'stone']]], [36, 16, 30, 18]),

  ...line(2401, 'Combat', [['Kitelet', 2, ['gale']], ['Gustray', 4, ['gale']], ['Stormanta', 6, ['gale', 'spark']]], [21, 30, 17, 32]),
  ...line(2404, 'Support', [['Cumulamb', 3, ['gale']], ['Nimbaram', 5, ['gale', 'tide']]], [34, 18, 25, 23]),
  ...line(2406, 'Tanker', [['Bellowhale', 5, ['gale', 'tide']]], [38, 21, 25, 16]),
  ...branch(2407, 2401, 'Support', ['Auroray', 6, ['gale', 'frost']], [28, 21, 21, 30]),
  ...line(2411, 'Tanker', [['Nyaminyut', 3, ['gale', 'gloom']]]),
  ...branch(2412, 2411, 'Tanker', ['Nyumbra', 7, ['gale', 'gloom']], [32, 22, 29, 17]),
  ...branch(2413, 2411, 'Support', ['Nyamelody', 5, ['gale', 'lumen']], SPREAD.Support),
  ...line(2414, 'Combat', [['Parasquall', 3, ['gale', 'venom']], ['Krakenopy', 5, ['gale', 'venom']]]),
  ...line(2421, 'Combat', [['Dragonflute', 6, ['gale', 'bloom']]], [20, 30, 16, 34]),

  ...line(2501, 'Tanker', [['Cairnlet', 2, ['stone']], ['Cairnox', 4, ['stone']], ['Dolmenace', 6, ['stone', 'gloom']]], [29, 20, 37, 14]),
  ...line(2504, 'Combat', [['Quarrat', 1, ['stone']], ['Cragnaw', 3, ['stone', 'ember']]], [25, 33, 22, 20]),
  ...line(2506, 'Support', [['Amethowl', 7, ['stone', 'lumen']]], [30, 20, 30, 20]),
  ...branch(2507, 2502, 'Support', ['Mosshenge', 6, ['stone', 'bloom']], [36, 18, 32, 14]),
  ...line(2511, 'Combat', [['Tumbleslate', 5, ['stone', 'gale']]]),

  ...line(2601, 'Combat', [['Hopfuse', 2, ['spark']], ['Jackafuse', 4, ['spark']], ['Thunderjack', 6, ['spark', 'gale']]], [19, 32, 16, 33]),
  ...line(2604, 'Support', [['Filabee', 3, ['spark']], ['Regalamp', 5, ['spark', 'lumen']]], [29, 22, 21, 28]),
  ...line(2606, 'Tanker', [['Coilossus', 7, ['spark', 'stone']]], [32, 22, 32, 14]),
  ...branch(2607, 2602, 'Combat', ['Shortfuse', 6, ['spark', 'gloom']], [20, 37, 14, 29]),
  ...line(2611, 'Combat', [['Fizzard', 2, ['spark', 'ember']], ['Finalizard', 4, ['spark', 'ember']]]),
  ...earned(2615, 'Combat', [['Reelectric', 7, ['spark', 'frost']]], [21, 31, 17, 31]),
  ...line(2621, 'Tanker', [['Stingalong', 4, ['spark', 'venom']], ['Scorpylon', 6, ['spark', 'venom']]], [29, 24, 33, 14]),
  ...line(2631, 'Support', [['Jouley', 2, ['spark']], ['Wombattery', 4, ['spark', 'stone']]], [33, 19, 28, 20]),

  ...line(2701, 'Support', [['Erminkle', 2, ['frost']], ['Erminence', 4, ['frost']], ['Rimeregent', 6, ['frost', 'lumen']]], [33, 22, 23, 22]),
  ...line(2704, 'Tanker', [['Yaklet', 1, ['frost']], ['Shiveryak', 3, ['frost', 'stone']]], [35, 20, 30, 15]),
  ...line(2706, 'Combat', [['Borealynx', 8, ['frost', 'lumen']]], [21, 33, 16, 30]),
  ...branch(2707, 2702, 'Combat', ['Stoatiletto', 6, ['frost', 'gloom']], [19, 33, 16, 32]),
  ...line(2711, 'Tanker', [['Floeling', 3, ['frost', 'tide']], ['Floemperor', 5, ['frost', 'tide']]]),
  ...line(2721, 'Combat', [['Aspicle', 4, ['frost', 'venom']], ['Cobrrra', 6, ['frost', 'venom']]], [22, 31, 18, 29]),
  ...line(2725, 'Support', [['Chinchillow', 3, ['frost', 'gloom']], ['Eiderdowager', 5, ['frost', 'gloom']]], [32, 19, 26, 23]),

  ...line(2801, 'Combat', [['Nudibrat', 2, ['venom']], ['Nudibrute', 4, ['venom']], ['Nudibaron', 6, ['venom', 'tide']]], [26, 30, 21, 23]),
  ...line(2804, 'Support', [['Tonicat', 3, ['venom']], ['Apothecat', 5, ['venom', 'bloom']]], [28, 23, 21, 28]),
  ...line(2806, 'Tanker', [['Bogre', 5, ['venom', 'bloom']]], [37, 24, 26, 13]),
  ...branch(2807, 2802, 'Tanker', ['Nudibastion', 6, ['venom', 'stone']], [33, 21, 34, 12]),
  ...line(2811, 'Support', [['Threadle', 1, ['venom', 'lumen']], ['Loominous', 3, ['venom', 'lumen']]]),
  ...line(2821, 'Combat', [['Chimlet', 4, ['venom', 'ember']], ['Fumigator', 6, ['venom', 'ember']]], [26, 31, 23, 20]),

  ...line(2901, 'Support', [['Mopewing', 2, ['gloom']], ['Dolemoth', 4, ['gloom']], ['Requimoth', 6, ['gloom', 'venom']]], [31, 22, 22, 25]),
  ...line(2904, 'Combat', [['Lurelet', 3, ['gloom']], ['Anglurk', 5, ['gloom', 'tide']]], [28, 33, 21, 18]),
  ...line(2906, 'Combat', [['Hollowulf', 5, ['gloom', 'bloom']]], [22, 32, 17, 29]),
  ...branch(2907, 2902, 'Support', ['Lullamoth', 6, ['gloom', 'lumen']], [30, 22, 21, 27]),
  ...line(2921, 'Support', [['Egretful', 6, ['gloom', 'tide']]], [28, 22, 20, 30]),

  ...line(3001, 'Tanker', [['Lampinch', 2, ['lumen']], ['Lampincer', 4, ['lumen']], ['Pharoclaw', 6, ['lumen', 'stone']]], [28, 23, 34, 15]),
  ...line(3004, 'Combat', [['Prismite', 1, ['lumen']], ['Prismantis', 3, ['lumen', 'tide']]], [19, 35, 18, 28]),
  ...line(3006, 'Support', [['Halcyora', 5, ['lumen', 'gale']]], [30, 21, 20, 29]),
  ...branch(3007, 3002, 'Combat', ['Wreckluse', 6, ['gloom', 'tide']], [29, 32, 25, 14]),
  ...earned(3011, 'Combat', [['Insomnolotl', 6, ['lumen', 'ember']]], [26, 34, 20, 20]),
  ...line(3021, 'Combat', [['Monocalf', 4, ['lumen', 'gale']], ['Telescopard', 7, ['lumen', 'gale']]], [21, 34, 17, 28]),
  ...line(3025, 'Support', [['Astrolabrador', 8, ['lumen', 'spark']]], [29, 24, 20, 27]),

  ...warden(3101, 'Tollgrim', ['stone', 'gloom'], 'Tanker', [30, 24, 28, 18]),
  ...warden(3102, 'Murkmother', ['bloom', 'venom'], 'Support', [34, 25, 23, 18]),
  ...warden(3103, 'Slagmaw', ['ember', 'stone'], 'Combat', [28, 29, 25, 18]),
  ...warden(3104, 'Vanegloria', ['gale', 'spark'], 'Combat', [27, 28, 20, 25]),
  ...warden(3105, 'Thalassar', ['tide', 'gloom'], 'Tanker', [32, 26, 25, 17]),

  ...sleeper(3201, 'Harrowhull', ['tide', 'gloom'], 'Combat', [32, 26, 24, 18]),
  ...sleeper(3202, 'Axolullaby', ['gloom', 'bloom'], 'Combat', [34, 24, 23, 19]),
  ...sleeper(3203, 'Fugurnace', ['ember', 'lumen'], 'Combat', [32, 26, 26, 16]),
  ...sleeper(3204, 'Tempesteel', ['spark', 'frost'], 'Combat', [33, 29, 26, 12]),
  ...sleeper(3205, 'Horologgerhead', ['lumen', 'tide'], 'Combat', [34, 26, 28, 12]),
  ...part(3211, 'Anchor Arm', 'harrowhull', ['stone'], 'Combat', [30, 28, 24, 18]),
  ...part(3212, 'Hatch Arm', 'harrowhull', ['bloom'], 'Combat', [32, 22, 28, 18]),
  ...part(3221, 'Borrowed Dream', 'axolullaby', ['gloom'], 'Combat', [30, 27, 24, 19]),
  ...part(3231, 'Glass Bubble', 'fugurnace', ['frost'], 'Tanker', [34, 20, 26, 20]),
];
// How many forms stand before and after it
const stepsBefore = ({ evolvesFrom }: RosterEntry): number => (evolvesFrom === null ? 0 : 1 + stepsBefore(ENTRIES.find(({ id }) => id === evolvesFrom)!));
const stepsAfter = ({ id }: RosterEntry): number => Math.max(0, ...ENTRIES.filter(({ evolvesFrom }) => evolvesFrom === id).map((next) => 1 + stepsAfter(next)));
export const ROSTER: RosterEntry[] = ENTRIES.map((entry) => ({
  ...entry, evolvesTo: ENTRIES.filter(({ evolvesFrom }) => evolvesFrom === entry.id).map(({ id }) => id),
  stage: { at: stepsBefore(entry) + 1, of: stepsBefore(entry) + stepsAfter(entry) + 1 },
}));
