import type { ConditionId, StatusKind } from '@hollowtide/contracts';

interface ConditionDef { name: string; good: boolean; amount: number; describe: (percent: number) => string }

// What every hit adds to a fuse
export const FUSE_GROWS = 0.4;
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
};
