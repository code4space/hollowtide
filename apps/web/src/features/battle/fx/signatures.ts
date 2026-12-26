import type { Element } from '@hollowtide/contracts'
import { LOOKS } from './elements'
import { cage, chain, chorus, dome, drift, geyser, gust, jaws, orbit, pillars, rainfall, rose, slash, spiral, twinkle, type Part, type Scene } from './parts'

const FALLBACK: Part[] = [spiral('star', false), twinkle('star')]

// Built from shared parts
const SIGNATURES: Record<string, Part[]> = {
  shellParry: [dome('hoop', { count: 9, size: 1, radius: 44 }), dome('drop')],
  boardingAction: [slash(3), cage('coin', { count: 8, size: 2 })],
  undertow: [spiral('drop', true, { count: 44, size: 2, radius: 66 }), geyser('bubble', { size: 2, delay: 0.14 })],

  stoke: [geyser('flame', { size: 2 }), orbit('rock', { count: 5 })],
  backdraft: [spiral('flame', true, { radius: 70 }), rose('flame', 6, { delay: 0.22 })],
  bankTheCoals: [pillars('rock', { count: 7 }), gust('flame', { delay: 0.1 })],

  petalShelter: [dome('petal', { count: 30, size: 2 }), drift('petal', { color: 1 })],
  thornHarvest: [pillars('jaw', { count: 8, size: 2 }), slash(1, { delay: 0.16 })],
  sporeDive: [rainfall('orb', { count: 10, size: 2 }), rose('leaf', 5, { delay: 0.18 })],
  deepRoots: [pillars('bar', { count: 5, size: 1, radius: 30 }), geyser('leaf', { delay: 0.08 })],

  tailwind: [gust('feather', { count: 46 }), slash(1, { delay: 0.1 })],
  polarCurtain: [dome('bar', { count: 13, radius: 50 }), drift('flake')],
  deepBreath: [spiral('streak', true, { count: 44, size: 2, radius: 76 }), dome('bubble', { size: 2, delay: 0.16 })],

  standingStones: [pillars('pillar', { count: 3, size: 2, radius: 46 }), dome('rock', { count: 9, delay: 0.14 })],
  undermine: [geyser('rock', { count: 18, size: 2, radius: 24 }), cage('rock', { count: 4, delay: 0.1 })],

  overcharge: [rainfall('bar', { count: 6, size: 1 }), orbit('star', { count: 9 })],

  hoarfrostCloak: [dome('crystal', { count: 15, size: 2 }), drift('flake', { delay: 0.1 })],
  coldStiletto: [slash(1, { size: 4 }), rose('crystal', 4, { delay: 0.08, radius: 40 })],
  snowdrift: [gust('flake', { count: 52 }), drift('crystal')],
  auroraFang: [jaws(), gust('bar', { count: 14, delay: 0.12 })],

  livingReef: [pillars('crystal', { count: 8, size: 1, radius: 48 }), geyser('bubble', { size: 2 })],

  requiem: [chorus('note', { count: 4 }), drift('orb')],
  dreamDust: [drift('star', { count: 30 }), chorus('orb', { count: 2, delay: 0.1 })],
  falseLight: [twinkle('star', { count: 8, color: 2 }), jaws({ delay: 0.16, color: 1 })],

  shipbreaker: [geyser('drop', { count: 46, size: 2, radius: 34 }), cage('jaw', { count: 4, size: 4, radius: 70 }), rose('rock', 7, { delay: 0.14, radius: 60 })],
  rainbowJab: [slash(3, { size: 2 }), rose('star', 5, { delay: 0.18 })],

  shakeTheGlobe: [dome('flake', { count: 28, size: 2 }), drift('flake', { count: 30, delay: 0.12 })],
  morningLoom: [cage('bar', { count: 10, size: 1 }), chain({ delay: 0.12 })],

  nightShift: [twinkle('dot', { count: 10 }), rose('star', 5, { delay: 0.3 })],
  letItGo: [twinkle('flame', { count: 8, delay: 0.2 })],
  reelIn: [orbit('star', { count: 6, delay: 0.12 }), twinkle('dot', { count: 10, size: 2, delay: 0.2 })],
  teaAtFour: [drift('leaf', { count: 9 })],

  // Every Ultimate: gathers, then goes off
  windUp: [spiral('dot', true, { count: 40, size: 2, radius: 60, life: 0.3 })],
  ultimate: [rose('star', 8, { count: 56, size: 2, radius: 90 }), chorus('hoop', { count: 3, size: 2 }), geyser('streak', { count: 40, size: 2, radius: 40 }), slash(3, { size: 4 })],

  clapper: [chorus('hoop', { count: 4, size: 2 }), pillars('rock', { delay: 0.1 })],
  drinkDeep: [spiral('bubble', true, { count: 38, radius: 66 }), geyser('orb', { delay: 0.18 })],
  openFlue: [gust('flame', { count: 54, size: 2 }), geyser('flame', { delay: 0.12 })],
  fullTurn: [spiral('streak', false, { count: 40, radius: 74 }), gust('feather', { delay: 0.1 })],
  springAndNeap: [gust('drop', { count: 50, size: 2 }), dome('crescent', { count: 7, size: 2, delay: 0.12 })],
}

export const STAGED = Object.keys(SIGNATURES)

export function playSignature(skillId: string, element: Element | undefined, scene: Omit<Scene, 'colors'>) {
  const colors = element ? LOOKS[element].colors : LOOKS.lumen.colors
  for (const part of SIGNATURES[skillId] ?? FALLBACK) part({ ...scene, colors })
}
