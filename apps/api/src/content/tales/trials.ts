// What stands in the water, by the name of the form it would become
export interface TrialTale { name: string; text: string }
// STAND-IN: one for each great evolution is on the way
export const TRIAL_TALES: Record<string, TrialTale> = {};
export const trialTaleOf = (name: string): TrialTale => TRIAL_TALES[name] ?? { name: 'The Reflection', text: 'It looks into still water, and what looks back is larger.' };
