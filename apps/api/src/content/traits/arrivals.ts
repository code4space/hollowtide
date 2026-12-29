import type { TraitDef, TraitRules } from '../traits.js';

const trait = (name: string, description: string, rules: TraitRules): TraitDef => ({ name, description, rules });

export const ARRIVAL_TRAITS = {
  crumbino: trait('The More It Is Beaten', 'Every hit it takes makes it rise, up to 5 times. It takes 7% less damage for each', { rises: 5, padded: { by: 0.07, upTo: 0.35, of: 'rise' } }),
  chimlet: trait('Smoke and Fire', 'When fire and poison meet on a foe, whichever came first, a turn of the poison hurts at once and the fire burns on', { overlays: { from: 'poison', to: 'burn' }, lights: 1 }),
  capybarrow: trait('Nothing to Be Upset About', 'The first bad effect on the team each round sinks into its mound and grows a clover, up to 5', { buries: true }),
  aspicle: trait('Cold Blood', 'Its team can poison a chilled foe, and that poison hurts twice a turn. Hits slowed foes 25% harder',
    { overlays: { from: 'chill', to: 'poison' }, coldBlood: true, dealsMore: { when: 'slowed', by: 0.25 } }),
  egretful: trait('Take It Back', 'Once per battle, a teammate that would fall is back on its feet at once, with 20% HP', { undoes: 0.2 }),
  hibernaut: trait('Sleeps Through It', 'Asleep it takes 40% less damage. It is always up for its turn, restores 10% HP, and half of what it slept through joins its next hit',
    { soundSleep: { less: 0.4, heals: 0.1, keeps: 0.5 } }),
  chinchillow: trait('Strict About Bedtime', 'Its team can put a chilled foe to sleep, and the sleep takes the place of the chill', { overlays: { from: 'chill', to: 'sleep' } }),
  stingalong: trait('Down the Wire', '20% of every hit on it runs on into a shocked or poisoned foe instead', { wire: 0.2 }),
  monocalf: trait('Long Sight', 'Acts last in the first round. Never misses a foe it has Marked, and hits it 40% harder from the next round on', { watches: 0.4, lateStart: true }),
  dragonflute: trait('One Note Higher', 'Each of its hits is a note, and each note makes the next 5% stronger, up to 10 notes. The tune ends when somebody hits it', { tune: { by: 0.05, upTo: 10 } }),
  astrolabrador: trait('Reads the Sky', 'At the start of each round it warns whoever the foes are after, who gets a barrier', { foresees: 0.45 }),
  waddlet: trait('Two Left Boots', 'Its hits go wrong as well: they chip 1 Guard, slow for 2 turns, or land on another foe for 40%, never the same twice',
    { clumsy: [{ kind: 'chip', guard: 1 }, { kind: 'condition', id: 'spdDown', turns: 2, to: 'target' }, { kind: 'volley', power: 0.4, shots: 1, strays: true }] }),
  jouley: trait('Waste Not', 'Each turn 10 Momentum go into its battery, and all that the team would waste. It gives them back after the next ultimate', { hoards: { each: 10, upTo: 50 } }),
  nyumbra: trait('The Dark Between', 'Keeps up to 5 stars. Foes hit 4% less hard for each of them', { darkens: { by: 0.04, stars: 5 } }),
} satisfies Record<string, TraitDef>;
