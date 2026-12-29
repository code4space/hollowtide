import type { TraitDef } from '../traits.js';

const KITS = ['nyumbra', 'crumbino', 'chimlet', 'capybarrow', 'aspicle', 'egretful', 'hibernaut', 'chinchillow', 'stingalong', 'monocalf', 'dragonflute', 'astrolabrador', 'waddlet', 'jouley'] as const;
type ArrivalKit = (typeof KITS)[number];
// STAND-IN: replaced by the traits of the new families
export const ARRIVAL_TRAITS = Object.fromEntries(KITS.map((kit) => [kit, { name: 'Unmoved', description: 'Has 1 more Guard and cannot be delayed', rules: { steadfast: true } }])) as Record<ArrivalKit, TraitDef>;
