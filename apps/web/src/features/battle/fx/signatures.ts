import type { Element } from '@hollowtide/contracts'
import { LOOKS } from './elements'
import { cage, chain, chorus, dome, drift, geyser, gust, jaws, orbit, pillars, rainfall, rose, slash, spiral, twinkle, type Part, type Scene } from './parts'

const FALLBACK: Part[] = [spiral('star', false), twinkle('star')]

// Built from shared parts
const SIGNATURES: Record<string, Part[]> = {
  shellParry: [dome('hoop', { count: 9, size: 1, radius: 44 }), dome('drop')],
  boardingAction: [slash(3), cage('coin', { count: 8, size: 2 })],
  moonHum: [chorus('note'), dome('star', { count: 11, delay: 0.1 })],
  undertow: [spiral('drop', true, { count: 44, size: 2, radius: 66 }), geyser('bubble', { size: 2, delay: 0.14 })],

  stoke: [geyser('flame', { size: 2 }), orbit('rock', { count: 5 })],
  backdraft: [spiral('flame', true, { radius: 70 }), rose('flame', 6, { delay: 0.22 })],
  warmDraught: [rainfall('drop', { count: 20, size: 2, color: 1 }), dome('flame', { count: 17, size: 2, delay: 0.08 })],
  bankTheCoals: [pillars('rock', { count: 7 }), gust('flame', { delay: 0.1 })],

  petalShelter: [dome('petal', { count: 30, size: 2 }), drift('petal', { color: 1 })],
  thornHarvest: [pillars('jaw', { count: 8, size: 2 }), slash(1, { delay: 0.16 })],
  sporeDive: [rainfall('orb', { count: 10, size: 2 }), rose('leaf', 5, { delay: 0.18 })],
  deepRoots: [pillars('bar', { count: 5, size: 1, radius: 30 }), geyser('leaf', { delay: 0.08 })],

  tailwind: [gust('feather', { count: 46 }), slash(1, { delay: 0.1 })],
  polarCurtain: [dome('bar', { count: 13, radius: 50 }), drift('flake')],
  softLanding: [drift('feather', { count: 26, size: 2 }), orbit('dot', { count: 12, delay: 0.1 })],
  deepBreath: [spiral('streak', true, { count: 44, size: 2, radius: 76 }), dome('bubble', { size: 2, delay: 0.16 })],

  standingStones: [pillars('pillar', { count: 3, size: 2, radius: 46 }), dome('rock', { count: 9, delay: 0.14 })],
  circleOfStones: [orbit('rock', { count: 10, size: 2 }), chain()],
  undermine: [geyser('rock', { count: 18, size: 2, radius: 24 }), cage('rock', { count: 4, delay: 0.1 })],
  crystalResonance: [pillars('crystal', { count: 6, size: 2 }), chorus('crystal', { count: 2, delay: 0.08 })],

  chainSpark: [chain(), twinkle('star', { delay: 0.12 })],
  burnTheCandle: [geyser('flame', { count: 34, radius: 6, size: 2 }), slash(2, { delay: 0.12 })],
  overcharge: [rainfall('bar', { count: 6, size: 1 }), orbit('star', { count: 9 })],
  groundingCoil: [spiral('dot', false, { count: 44, size: 2 }), dome('star', { count: 9, delay: 0.12 })],

  hoarfrostCloak: [dome('crystal', { count: 15, size: 2 }), drift('flake', { delay: 0.1 })],
  coldStiletto: [slash(1, { size: 4 }), rose('crystal', 4, { delay: 0.08, radius: 40 })],
  snowdrift: [gust('flake', { count: 52 }), drift('crystal')],
  auroraFang: [jaws(), gust('bar', { count: 14, delay: 0.12 })],

  slowPaint: [rainfall('orb', { count: 14, size: 2, radius: 20 }), rose('bubble', 3, { delay: 0.14 })],
  livingReef: [pillars('crystal', { count: 8, size: 1, radius: 48 }), geyser('bubble', { size: 2 })],
  bitterMedicine: [rainfall('plus', { count: 12 }), spiral('bubble', false, { delay: 0.1 })],
  bogGrip: [cage('orb', { count: 10, size: 2 }), geyser('bubble', { count: 14, delay: 0.14 })],

  requiem: [chorus('note', { count: 4 }), drift('orb')],
  dreamDust: [drift('star', { count: 30 }), chorus('orb', { count: 2, delay: 0.1 })],
  falseLight: [twinkle('star', { count: 8, color: 2 }), jaws({ delay: 0.16, color: 1 })],
  hollowHowl: [chorus('crescent', { count: 3, size: 1 }), spiral('orb', true, { delay: 0.14 })],

  guidingBeam: [rainfall('bar', { count: 9, size: 1, radius: 12 }), orbit('star', { count: 6, delay: 0.1 })],
  shipbreaker: [geyser('drop', { count: 46, size: 2, radius: 34 }), cage('jaw', { count: 4, size: 4, radius: 70 }), rose('rock', 7, { delay: 0.14, radius: 60 })],
  rainbowJab: [slash(3, { size: 2 }), rose('star', 5, { delay: 0.18 })],
  daybreak: [dome('bar', { count: 9, size: 1, radius: 60 }), geyser('star', { count: 16, delay: 0.12 })],

  specialDelivery: [slash(1, { size: 2 }), twinkle('petal', { count: 18, size: 2, delay: 0.1 })],
  swingBack: [spiral('drop', true, { count: 30, size: 2, radius: 70 }), geyser('drop', { count: 24, size: 2, delay: 0.16 })],
  lastLight: [spiral('flame', true, { count: 30, radius: 50 }), drift('orb', { delay: 0.2 })],
  parade: [chorus('note', { count: 4, size: 2 }), orbit('petal', { count: 12, delay: 0.1 })],
  shakeTheGlobe: [dome('flake', { count: 28, size: 2 }), drift('flake', { count: 30, delay: 0.12 })],
  nyut: [geyser('orb', { count: 34, size: 2, radius: 40 }), chorus('hoop', { count: 2, size: 2, delay: 0.12 })],
  musicBox: [chorus('note', { count: 3 }), orbit('dot', { count: 14, delay: 0.1 })],
  cloudburst: [rainfall('drop', { count: 34, size: 2 }), gust('streak', { delay: 0.12 })],
  fullStop: [cage('rock', { count: 9, size: 2 }), geyser('rock', { count: 14, delay: 0.12 })],
  grandFinale: [twinkle('dot', { count: 10 }), spiral('star', true, { count: 26, delay: 0.1 })],
  roomForAll: [dome('crystal', { count: 11, size: 2, radius: 52 }), drift('drop', { delay: 0.1 })],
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
