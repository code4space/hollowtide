import type { ConditionId, PassiveView, StatusKind } from '@hollowtide/contracts';
import type { SkillEffect } from './effects.js';
import type { KitId } from './roster.js';
import { ARRIVAL_TRAITS } from './traits/arrivals.js';

export type HitMoment = 'behind' | 'acted' | 'cracked' | 'poisoned' | 'fastest' | 'nearlyDown' | 'seeded' | 'last' | 'drained' | 'struck' | 'drawn' | 'weather' | 'slowed';
// Each rule has one hook in the engine
export interface TraitRules {
  dealsMore?: { when: HitMoment; by: number }; ripens?: { by: number; upTo: number }; leadsIn?: number; unerring?: boolean;
  tipsOver?: number; curled?: number; stokes?: { by: number; momentum: number }; brands?: { status: StatusKind; chance: number };
  // For each effect it has swallowed, or whatever else it counts
  padded?: { by: number; upTo: number; of?: ConditionId }; sings?: { by: number; upTo: number };
  keepsBarrier?: number; sticky?: boolean; snow?: number; splinters?: number;
  rage?: number; mourning?: number; streak?: { by: number; upTo: number };
  critAgainst?: { when: StatusKind | 'marked'; by: number }; critDamage?: number; critHeals?: number;
  firstHitLess?: number; shelter?: number; dampens?: { foes: 'chilled' | 'poisoned' | 'marked' | 'muffled' | 'smitten'; by: number };
  tougher?: Partial<Record<StatusKind, number>>; immune?: StatusKind; clearMinds?: boolean;
  stores?: { by: number; upTo: number }; answers?: { chance: number; status?: StatusKind; condition?: ConditionId };
  slipGives?: number; reefBreaks?: boolean; anotherTurn?: boolean; lastWord?: number;
  mourners?: number; salvages?: number; lifeline?: number;
  healsWounded?: number; healsInCalm?: number; healsGrow?: { by: number; upTo: number }; feedsOnBurns?: number; feedsOnPoison?: number; springs?: number;
  // For a teammate that Guards
  hosts?: { heals: number; momentum: number };
  statusShorter?: number; poisonLonger?: number; deepSleep?: boolean;
  // How often hits can make it rise
  rises?: number;
  // On foes, one status takes the place of another
  overlays?: { from: StatusKind; to: StatusKind };
  // Turns of poison that go off in a fire
  lights?: number; coldBlood?: boolean;
  // The first trouble of each round
  buries?: boolean;
  undoes?: number;
  soundSleep?: { less: number; heals: number; keeps: number };
  // Share of a hit that runs on into a foe
  wire?: number;
  watches?: number; lateStart?: boolean;
  tune?: { by: number; upTo: number };
  foresees?: number;
  clumsy?: SkillEffect[];
  // Each turn, and whatever would go to waste
  hoards?: { each: number; upTo: number };
  darkens?: { by: number; stars: number };
  barrierLonger?: number; opensWith?: number; hums?: number; steadfast?: boolean; swift?: number; bottle?: number;
}
export interface TraitDef extends PassiveView { rules: TraitRules }
const trait = (name: string, description: string, rules: TraitRules): TraitDef => ({ name, description, rules });

export const TRAITS: Record<KitId, TraitDef> = {
  ...ARRIVAL_TRAITS,
  brinepup: trait('Salt Worn', 'The first hit it takes each round deals 30% less', { firstHitLess: 0.3 }),
  buccanotter: trait('Swagger', 'Slipping a hit gives 15 Momentum', { slipGives: 15 }),
  dewmote: trait('Low Tide', 'Its healing is 50% stronger on anyone below half HP', { healsWounded: 0.5 }),
  strandelope: trait('First Ripple', 'Hits 40% harder against anyone who is slowed, or has not acted this round', { dealsMore: { when: 'behind', by: 0.4 } }),

  cinderkid: trait('Fever', '12% more attack for each quarter of its HP that is missing', { rage: 0.12 }),
  blazehart: trait('Fleet Fire', 'Once per battle, a knockout gives it another turn', { anotherTurn: true }),
  kettlewren: trait('Rolling Boil', 'Its healing grows 8% each round, up to 40%', { healsGrow: { by: 0.08, upTo: 0.4 } }),
  kilnadillo: trait('Heat Sink', 'Whenever a burn hurts anyone, it restores 8% HP and its teammates 4%', { feedsOnBurns: 0.08 }),

  thimbloom: trait('Evergreen', 'Statuses on the team last 1 turn less', { statusShorter: 1 }),
  briarmour: trait('Barbed', '30% chance to poison anyone who strikes it', { answers: { chance: 0.3, status: 'poison' } }),
  sporrow: trait('Long Season', 'Poison that its team causes lasts 3 turns longer', { poisonLonger: 3 }),
  mangrave: trait('Canopy', 'Teammates take 12% less damage while it stands', { shelter: 0.12 }),

  kitelet: trait('High Air', 'Hits 45% harder while it is the fastest on the field', { dealsMore: { when: 'fastest', by: 0.45 } }),
  auroray: trait('Cold Front', 'Chilled foes deal 20% less damage', { dampens: { foes: 'chilled', by: 0.2 } }),
  cumulamb: trait('Silver Lining', 'The first time each member of the team drops below 35% HP, it gets a barrier', { lifeline: 0.9 }),
  bellowhale: trait('Big Lungs', 'Its barriers last one more round', { barrierLonger: 1 }),

  cairnlet: trait('Unmoved', 'Has 1 more Guard and cannot be delayed', { steadfast: true }),
  mosshenge: trait('Old Growth', 'The team restores 4% HP at the start of its turn', { springs: 0.04 }),
  quarrat: trait('Chisel Teeth', 'Deals 35% more damage to foes that are Broken or burning', { dealsMore: { when: 'cracked', by: 0.35 } }),
  amethowl: trait('Clear Mind', 'Nobody on the team can be put to sleep or Muffled', { clearMinds: true }),

  hopfuse: trait('Live Wire', 'Each of its moves has a 35% chance to shock. 50% more critical chance against shocked foes', { brands: { status: 'shock', chance: 0.35 }, critAgainst: { when: 'shock', by: 0.5 } }),
  shortfuse: trait('Last Spark', 'Hits 25% harder below 35% HP. When it faints, every foe takes a 50% hit', { dealsMore: { when: 'nearlyDown', by: 0.25 }, lastWord: 0.5 }),
  filabee: trait('Hive Hum', 'Attacks and skills of teammates give 6 more Momentum', { hums: 6 }),
  coilossus: trait('Capacitor', 'Every hit it takes makes its next hit 20% stronger, up to 90%', { stores: { by: 0.2, upTo: 0.9 } }),

  erminkle: trait('Good Posture', 'The whole team starts the battle with a barrier', { opensWith: 1.1 }),
  stoatiletto: trait('Perfect Point', 'Its critical hits deal double damage. Hits 65% harder while foes must target a teammate', { critDamage: 2, dealsMore: { when: 'drawn', by: 0.65 } }),
  yaklet: trait('Thick Coat', 'Burn and poison hurt it half as much, and it cannot be chilled', { tougher: { burn: 0.5, poison: 0.5 }, immune: 'chill' }),
  borealynx: trait('Night Hunter', '40% more critical chance against Marked foes. A critical hit restores 25% of its HP', { critAgainst: { when: 'marked', by: 0.4 }, critHeals: 0.25 }),

  nudibrat: trait('Warning Colours', 'Deals 40% more damage to poisoned foes', { dealsMore: { when: 'poisoned', by: 0.4 } }),
  nudibastion: trait('Reef Skin', 'When its barrier breaks, the attacker is poisoned and loses 1 Guard', { reefBreaks: true }),
  tonicat: trait('Spare Bottle', 'When poison hurts a foe, your weakest teammate restores 5% HP. The first teammate to drop below 35% HP restores 20%', { feedsOnPoison: 0.05, bottle: 0.2 }),
  bogre: trait('Thick Mud', 'Poisoned foes deal 15% less damage. 35% chance to slow anyone who strikes it', { dampens: { foes: 'poisoned', by: 0.15 }, answers: { chance: 0.35, condition: 'spdDown' } }),

  mopewing: trait('Mourner', 'When a teammate falls, the others hit 15% harder for 2 turns', { mourners: 0.15 }),
  lullamoth: trait('Sandman', 'Sleeping foes do not wake from the first hit', { deepSleep: true }),
  lurelet: trait('Ambush', 'Hits 25% harder against anyone who already acted this round', { dealsMore: { when: 'acted', by: 0.25 } }),
  hollowulf: trait('Lone Winter', 'Hits 35% harder against anyone already hit this round. 25% more attack for each fallen teammate', { dealsMore: { when: 'struck', by: 0.35 }, mourning: 0.25 }),

  lampinch: trait('Steady Light', 'Marked foes deal 25% less damage', { dampens: { foes: 'marked', by: 0.25 } }),
  wreckluse: trait('Salvage', 'Raises a barrier whenever a foe is Broken', { salvages: 1.5 }),
  prismite: trait('Rhythm', 'Each hit in a row on the same target is 6% stronger, up to 36%', { streak: { by: 0.06, upTo: 0.36 } }),
  halcyora: trait('Early Bird', 'The slowest teammate is 25% faster. Its healing is 35% stronger under a clear sky', { swift: 0.25, healsInCalm: 0.35 }),

  cupidkodok: trait('Never Missed', 'Its hits never miss. Smitten foes deal 35% less damage to the whole team', { unerring: true, dampens: { foes: 'smitten', by: 0.35 } }),
  tboy: trait('Never Stays Down', 'Once per battle it tips over instead of fainting. If no foe finishes it, it comes back up next turn with 25% HP', { tipsOver: 0.25 }),
  inkeeper: trait('Open All Night', 'Whoever Guards on its team restores 8% HP and gives 8 more Momentum', { hosts: { heals: 0.08, momentum: 8 } }),
  insomnolotl: trait('Waits Up', 'Cannot be put to sleep. Hits 35% harder against whoever acts last in the round', { immune: 'sleep', dealsMore: { when: 'last', by: 0.35 } }),
  pufferglass: trait('Still Warm', 'Up to 35% of its HP stays as barrier from round to round. 30% chance to burn anyone who strikes it', { keepsBarrier: 0.35, answers: { chance: 0.3, status: 'burn' } }),
  reelectric: trait('Live Rail', 'Cannot be shocked. Hits 30% harder against anyone who is slowed, or has not acted this round', { immune: 'shock', dealsMore: { when: 'behind', by: 0.3 } }),
  tortock: trait('In Good Time', 'Has 1 more Guard and cannot be delayed. The first teammate to drop below 35% HP restores 10%', { steadfast: true, bottle: 0.1 }),
  nyaminyut: trait('Round Belly', 'Takes 15% less damage for each effect it holds, up to 45%', { padded: { by: 0.15, upTo: 0.45 } }),
  nyamelody: trait('Refrain', 'At the start of its turn the team restores 2% HP for each effect it holds, up to 8%', { sings: { by: 0.02, upTo: 0.08 } }),
  snuffox: trait('Smoulder', 'Each of its moves has a 60% chance to burn. Putting a fire out gives 15 Momentum and makes its next hit 50% stronger', { brands: { status: 'burn', chance: 0.6 }, stokes: { by: 0.5, momentum: 15 } }),
  floeling: trait('Old Ice', 'Its barrier does not melt: up to 70% of its HP stays from round to round', { keepsBarrier: 0.7 }),
  fizzard: trait('Since Spring', 'Hits 8% harder for each round that has passed, up to 48%', { ripens: { by: 0.08, upTo: 0.48 } }),
  threadle: trait('Sticky End', 'Whoever hits a teammate through its threads is slowed for 2 turns', { sticky: true }),
  trumpetal: trait('Marching Order', 'A teammate that acts right after it hits 35% harder', { leadsIn: 0.35 }),
  parasquall: trait('Own Weather', 'Hits 30% harder in any weather', { dealsMore: { when: 'weather', by: 0.3 } }),
  glasshush: trait('About to Snow', 'When its glass breaks, every foe takes a 50% hit, is slowed for 2 turns and has an 85% chance to be chilled', { snow: 0.85, splinters: 0.5 }),
  tumbleslate: trait('Curled Up', 'While it rolls, its Guard cannot be chipped and it takes 20% less damage', { curled: 0.2 }),

  tollgrim: trait('Under the Rim', 'Muffled foes deal 25% less damage', { dampens: { foes: 'muffled', by: 0.25 } }),
  murkmother: trait('Thirst', 'Hits 20% harder against seeded foes', { dealsMore: { when: 'seeded', by: 0.2 } }),
  slagmaw: trait('Slag Crust', 'Burn hurts it 70% less', { tougher: { burn: 0.3 } }),
  vanegloria: trait('Weather Eye', 'Hits 20% harder against whoever acts last in the round', { dealsMore: { when: 'last', by: 0.2 } }),
  thalassar: trait('Dead Calm', 'Hits 20% harder while the other side has less than 30 Momentum', { dealsMore: { when: 'drained', by: 0.2 } }),
  axolullaby: trait('Baby Frills', 'Poison hurts it 60% less, and it cannot be put to sleep', { tougher: { poison: 0.4 }, immune: 'sleep' }),
  fugurnace: trait('Annealed', 'Burn hurts it 80% less', { tougher: { burn: 0.2 } }),
  tempesteel: trait('Nothing to Hold', 'Cannot be shocked', { immune: 'shock' }),
  horologgerhead: trait('Shellworks', 'Burn and poison hurt it half as much', { tougher: { burn: 0.5, poison: 0.5 } }),
  harrowhull: trait('Barnacled', 'Burn and poison hurt it 60% less', { tougher: { burn: 0.4, poison: 0.4 } }),
};
export const traitOf = ({ kit }: { kit: KitId }): PassiveView => {
  const { name, description } = TRAITS[kit];
  return { name, description };
};
