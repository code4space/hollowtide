import type { TraitDef, TraitRules } from '../traits.js';

const trait = (name: string, description: string, rules: TraitRules): TraitDef => ({ name, description, rules });

export const ARRIVAL_TRAITS = {
  crumbino: trait('The More It Is Beaten', 'Every hit it takes makes it rise, up to 5 times. It takes 5% less damage for each', { rises: 5, padded: { by: 0.05, upTo: 0.25, of: 'rise' } }),
  chimlet: trait('Smoke and Fire', 'When a poisoned foe catches fire, 2 turns of the poison hurt at once, and it goes on burning', { overlays: { from: 'poison', to: 'burn' }, lights: 2 }),
  capybarrow: trait('Nothing to Be Upset About', 'The first bad effect on the team each round sinks into its mound and grows a clover, up to 5', { buries: true }),
  aspicle: trait('Cold Blood', 'Its team can poison a chilled foe, and that poison hurts twice a turn. Hits slowed foes 20% harder',
    { overlays: { from: 'chill', to: 'poison' }, coldBlood: true, dealsMore: { when: 'slowed', by: 0.2 } }),
  egretful: trait('Take It Back', 'Once per battle, a teammate that would fall is back on its feet at once, with 30% HP', { undoes: 0.3 }),
  hibernaut: trait('Sleeps Through It', 'Asleep it takes 40% less damage. It is always up for its turn, restores 10% HP, and half of what it slept through joins its next hit',
    { soundSleep: { less: 0.4, heals: 0.1, keeps: 0.5 } }),
  chinchillow: trait('Strict About Bedtime', 'Its team can put a chilled foe to sleep, and the sleep takes the place of the chill', { overlays: { from: 'chill', to: 'sleep' } }),
  stingalong: trait('Down the Wire', '30% of every hit on it runs on into a shocked or poisoned foe instead', { wire: 0.3 }),
  monocalf: trait('Long Sight', 'Acts last in the first round. Never misses a foe it has Marked, and hits it 40% harder from the next round on', { watches: 0.4, lateStart: true }),
  dragonflute: trait('One Note Higher', 'Each of its hits is a note, and each note makes the next 5% stronger, up to 10 notes. The tune ends when somebody hits it', { tune: { by: 0.05, upTo: 10 } }),
  astrolabrador: trait('Reads the Sky', 'At the start of each round it warns whoever the foes are after, who gets a barrier', { foresees: 1.1 }),
  waddlet: trait('Two Left Boots', 'Its hits go wrong as well: they chip 1 Guard, slow for 2 turns, or land on another foe for 40%, never the same twice',
    { clumsy: [{ kind: 'chip', guard: 1 }, { kind: 'condition', id: 'spdDown', turns: 2, to: 'target' }, { kind: 'volley', power: 0.4, shots: 1, strays: true }] }),
  jouley: trait('Waste Not', 'Keeps up to 50 Momentum that the team would waste, and gives it back after the next ultimate', { hoards: 50 }),
  nyumbra: trait('The Dark Between', 'Keeps up to 5 stars. Foes hit 4% less hard for each of them', { darkens: { by: 0.04, stars: 5 } }),
} satisfies Record<string, TraitDef>;
