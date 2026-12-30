import type { Element, WeatherId, WeatherKind } from '@hollowtide/contracts';

export const WEATHER_ROUNDS = 4;
export const WEATHER_POWER = 0.2;
export const RAINS = { barrier: 0.7, crit: 0.06, growth: 1.3, longer: 1, wading: 0.15 };

export interface WeatherDef { name: string; elements: [Element, Element]; rule: string; begins: string }
export const WEATHERS: Record<WeatherId, WeatherDef> = {
  springTide: { name: 'Spring Tide', elements: ['tide', 'frost'], rule: 'Nobody can be burned, and anyone chilled or slowed takes 15% more damage', begins: 'The water comes up to your ankles.' },
  kilnHeat: { name: 'Kiln Heat', elements: ['ember', 'stone'], rule: 'New barriers are 30% weaker', begins: 'The air begins to shimmer.' },
  thunderhead: { name: 'Thunderhead', elements: ['gale', 'spark'], rule: 'Critical chance is 6% higher', begins: 'Clouds pile up overhead.' },
  overgrowth: { name: 'Overgrowth', elements: ['bloom', 'venom'], rule: 'Healing and poison are 30% stronger', begins: 'Everything starts to grow.' },
  longDusk: { name: 'Long Dusk', elements: ['gloom', 'lumen'], rule: 'Statuses and marks last one turn longer', begins: 'The light goes low and stays there.' },
};

export function weatherKind(id: WeatherId): WeatherKind {
  const { name, elements, rule } = WEATHERS[id];
  const [first, second] = elements.map((element) => element[0]!.toUpperCase() + element.slice(1));
  return { id, name, elements, description: `${first} and ${second} hit ${Math.round(WEATHER_POWER * 100)}% harder. ${rule}.` };
}
