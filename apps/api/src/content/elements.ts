import type { Element } from '@hollowtide/contracts';

// Each element beats two and loses to two. Beating one also means resisting it
export const STRONG_AGAINST: Record<Element, [Element, Element]> = {
  tide: ['ember', 'spark'],
  ember: ['bloom', 'frost'],
  bloom: ['stone', 'venom'],
  gale: ['bloom', 'gloom'],
  stone: ['spark', 'lumen'],
  spark: ['gale', 'gloom'],
  frost: ['tide', 'stone'],
  venom: ['tide', 'gale'],
  gloom: ['ember', 'lumen'],
  lumen: ['venom', 'frost'],
};
export const ELEMENTS = Object.keys(STRONG_AGAINST) as Element[];

const WEAK = 1.5;
const RESIST = 0.67;

export const effectiveness = (attack: Element, defender: Element[]): number =>
  defender.reduce((total, element) =>
    STRONG_AGAINST[attack].includes(element) ? total * WEAK : STRONG_AGAINST[element].includes(attack) ? total * RESIST : total, 1);

export const hurts = (attack: Element, defender: Element[]) => effectiveness(attack, defender) > 1.05;
export const defenceProfile = (elements: Element[]) => ({
  weakTo: ELEMENTS.filter((attack) => effectiveness(attack, elements) > 1.05),
  resists: ELEMENTS.filter((attack) => effectiveness(attack, elements) < 0.95),
});
