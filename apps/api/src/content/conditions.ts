import type { ConditionId, StatusKind } from '@hollowtide/contracts';

// Bound ones cannot be taken or cured, lasting ones have no turns, prompt ones count the turn they came in
interface ConditionDef { name: string; good: boolean; amount: number; describe: (percent: number, stock: number) => string; bound?: true; lasts?: true; prompt?: true }

// What every hit adds to a fuse
export const FUSE_GROWS = 0.4;
// Turns of a status that ripen at once, more would melt anyone
export const RIPENS = 2;
// Troubles that fit into one mound
export const MOST_CLOVER = 5;
// How one of them is called on a card
export const STACKS: Partial<Record<ConditionId, string>> = { rise: 'time it has risen', clover: 'clover on its mound' };
// What attackers may get from them
export const COATS: Partial<Record<ConditionId, StatusKind>> = { cinders: 'burn', static: 'shock', cloak: 'chill', toxin: 'poison' };

// Amount is the strength at skill rank 1
export const CONDITIONS: Record<ConditionId, ConditionDef> = {
  atkUp: { name: 'Attack Up', good: true, amount: 0.3, describe: (n) => `Attack is ${n}% higher` },
  atkDown: { name: 'Attack Down', good: false, amount: 0.25, describe: (n) => `Attack is ${n}% lower` },
  defUp: { name: 'Defence Up', good: true, amount: 0.4, describe: (n) => `Defence is ${n}% higher` },
  defDown: { name: 'Defence Down', good: false, amount: 0.35, describe: (n) => `Defence is ${n}% lower` },
  spdUp: { name: 'Speed Up', good: true, amount: 0.3, describe: (n) => `Speed is ${n}% higher` },
  spdDown: { name: 'Speed Down', good: false, amount: 0.3, describe: (n) => `Speed is ${n}% lower` },
  regen: { name: 'Regrowth', good: true, amount: 0.07, describe: (n) => `Restores ${n}% HP at the start of each turn` },
  thorns: { name: 'Thorns', good: true, amount: 0.35, describe: (n) => `Returns ${n}% of each hit to the attacker` },
  cinders: { name: 'Cinder Coat', good: true, amount: 0.6, describe: (n) => `Attackers have a ${n}% chance to be burned` },
  static: { name: 'Static Coat', good: true, amount: 0.5, describe: (n) => `Attackers have a ${n}% chance to be shocked` },
  cloak: { name: 'Frost Cloak', good: true, amount: 0.6, describe: (n) => `Attackers have a ${n}% chance to be chilled` },
  toxin: { name: 'Toxic Coat', good: true, amount: 0.7, describe: (n) => `Attackers have a ${n}% chance to be poisoned` },
  glare: { name: 'Glare', good: true, amount: 1, describe: (n) => `Attackers have a ${n}% chance to be Marked` },
  marked: { name: 'Marked', good: false, amount: 0.25, describe: (n) => `Takes ${n}% more damage from hits` },
  evasion: { name: 'Evasion', good: true, amount: 0.35, describe: (n) => `Has a ${n}% chance to slip each hit` },
  guarded: { name: 'Guarded', good: true, amount: 0.2, describe: (n) => `Takes ${n}% less damage from hits` },
  mirror: { name: 'Mirror', good: true, amount: 0.8, describe: (n) => `Returns ${n}% of the next hit to the attacker` },
  counter: { name: 'Counter', good: true, amount: 0.7, describe: (n) => `Strikes back at ${n}% power when hit` },
  seeded: { name: 'Seeded', good: false, amount: 0.06, describe: (n) => `Loses ${n}% HP each turn, which heals the other side` },
  fuse: { name: 'Lit Fuse', good: false, amount: 2.1, describe: (n) => `Hits for ${n}% when it runs out, 40% more for each hit taken until then` },
  muffled: { name: 'Muffled', good: false, amount: 1, describe: () => 'Cannot use skills' },
  withered: { name: 'Withered', good: false, amount: 0.5, describe: (n) => `Healing received is ${n}% lower` },
  linked: { name: 'Linked', good: true, amount: 0.2, describe: (n) => `The team shares all damage, and ${n}% of it is lost on the way` },
  heartstring: { name: 'Heartstring', good: true, amount: 0.5, bound: true, describe: (n) => `Whatever heals it also heals the one on the other end, by ${n}%` },
  smitten: { name: 'Smitten', good: false, amount: 0.4, describe: (n) => `Hits whoever charmed it ${n}% more softly` },
  threads: { name: 'Threads', good: true, amount: 0.3, describe: (n, held) => `Threads catch ${n}% of each hit and give it back as healing when they end. They hold ${held}` },
  glass: { name: 'Under Glass', good: true, amount: 0.3, bound: true, describe: (n, left) => `Its glass takes ${n}% of each hit on the team. It breaks after ${left} more` },
  rolling: { name: 'Rolling', good: true, amount: 0.25, bound: true, lasts: true, describe: (n) => `Its roll hits ${n}% harder. Any other move ends it` },
  echoes: { name: 'Echoes', good: true, amount: 0, bound: true, lasts: true, describe: (_, held) => `Holds ${held} swallowed ${held === 1 ? 'effect' : 'effects'}` },
  lit: { name: 'Lit', good: true, amount: 0, bound: true, lasts: true, describe: () => 'Something goes off at the start of its next turn, unless it faints first' },
  storm: { name: 'Storm Warning', good: true, amount: 1, bound: true, lasts: true, describe: (n) => `Whoever acts first next round is struck for ${n}%, as long as it stands` },
  pressed: { name: 'Pressing', good: true, amount: 0.25, bound: true, prompt: true, describe: (n) => `Hits ${n}% harder on the captain's word` },
  braced: { name: 'Bracing', good: true, amount: 0.35, bound: true, describe: (n) => `Takes ${n}% less damage on the captain's word` },
  held: { name: 'Held', good: false, amount: 0, bound: true, lasts: true, describe: () => 'Cannot act until whatever holds it lets go' },
  rise: { name: 'Risen', good: true, amount: 0.06, bound: true, lasts: true, describe: (n, times) => `Has risen ${times} ${times === 1 ? 'time' : 'times'}. Takes ${n}% less damage for each` },
  clover: { name: 'Clover', good: true, amount: 0, bound: true, lasts: true, describe: (_, grown) => `${grown} clover on its mound, one for each trouble it buried. Its healing grows with them` },
  tucked: { name: 'Tucked In', good: true, amount: 0.15, describe: (n) => `Restores ${n}% HP when it ends` },
  tune: { name: 'Tune', good: true, amount: 0.05, bound: true, lasts: true, describe: (n, notes) => `${notes} ${notes === 1 ? 'note' : 'notes'} into its tune. Each makes its hits ${n}% stronger, until somebody hits it` },
  battery: { name: 'Battery', good: true, amount: 0, bound: true, lasts: true, describe: (_, held) => `Holds ${held} Momentum for later` },
  closed: { name: 'Closed', good: false, amount: 0, describe: () => 'Cannot gain HP, barriers or helpful effects' },
  tipped: { name: 'Tipped Over', good: false, amount: 0, bound: true, lasts: true, describe: () => 'Comes back up on its next turn, unless somebody finishes it first' },
};
