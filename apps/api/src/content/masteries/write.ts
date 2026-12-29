import type { EffectKind, Receiver, SkillEffect } from '../effects.js';
import type { Mastery } from '../masteries.js';
import type { EffectOf } from '../strength.js';

// Something new on top of the ability
export const adds = (name: string, text: string, ...add: SkillEffect[]): Mastery => ({ name, text, add });

const inside = (effect: SkillEffect, edit: (effects: SkillEffect[]) => SkillEffect[]): SkillEffect =>
  (effect.kind === 'later' ? { ...effect, effects: edit(effect.effects) } : effect.kind === 'snuff' ? { ...effect, gives: edit(effect.gives) } : effect);
// Something it does already, done better. Looks into late and conditional parts as well
export function deepens<K extends EffectKind>(name: string, text: string, kind: K, change: (effect: EffectOf<K>) => Partial<EffectOf<K>>): Mastery {
  const edit = (effects: SkillEffect[]): SkillEffect[] => effects.map((effect) => inside(effect.kind === kind ? { ...effect, ...change(effect as EffectOf<K>) } as SkillEffect : effect, edit));
  return { name, text, change: edit };
}
// More of what comes when a fire goes out, or a turn later
export const addsInside = (name: string, text: string, kind: 'later' | 'snuff', ...add: SkillEffect[]): Mastery =>
  ({ name, text, change: (effects) => effects.map((effect) => (effect.kind === kind ? inside(effect, (parts) => [...parts, ...add]) : effect)) });
// For whoever the ability is for, one teammate or all of them
export const addsForWhom = (name: string, text: string, kind: 'barrier' | 'heal', give: (to: Receiver) => SkillEffect): Mastery => ({
  name, text, change: (effects) => {
    const first = effects.find((effect): effect is EffectOf<'barrier'> | EffectOf<'heal'> => effect.kind === kind);
    return first ? [...effects, give(first.to)] : effects;
  },
});
