import { WEATHER_ROUNDS, weatherKind } from '../content/weather.js';
import type { WeatherId, WeatherView } from '@hollowtide/contracts';
import { cure } from './ailments.js';
import type { BattleState, Scene } from './types.js';

export const weatherView = ({ weather }: Pick<BattleState, 'weather'>): WeatherView | null =>
  weather && { ...weatherKind(weather.id), roundsLeft: weather.rounds };

export function setWeather(scene: Scene, id: WeatherId | null) {
  const { state, events } = scene;
  if (!id && !state.weather) return;
  state.weather = id && { id, rounds: WEATHER_ROUNDS };
  events.push({ t: 'weather', weather: weatherView(state) });
  if (id === 'springTide') for (const unit of state.units) if (unit.status?.kind === 'burn') cure(scene, unit);
}
export function keepWeather({ state, events }: Scene, rounds: number) {
  if (!state.weather) return;
  state.weather.rounds += rounds;
  events.push({ t: 'weather', weather: weatherView(state) });
}
export function ageWeather(scene: Scene) {
  const { state } = scene;
  if (!state.weather || state.round === 1) return;
  state.weather.rounds -= 1;
  if (state.weather.rounds <= 0) setWeather(scene, null);
}
