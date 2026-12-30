/** When things happen in the sound of an ultimate, in seconds. */
export interface Beats {
  /** Length of the rise. The strike follows here. */
  rise: number
  /** Into the strike: a blow lands, or the help arrives. */
  blows: readonly number[]
}

export const BEATS = {
  underOath: { rise: 0.75, blows: [0.02] },
  fullBroadside: { rise: 0.7, blows: [0, 0.16, 0.29, 0.47, 0.58, 0.76, 0.98] },
  highC: { rise: 0.75, blows: [0.42] },
  alreadyLanded: { rise: 0.6, blows: [0] },
  everyLetter: { rise: 0.7, blows: [0, 0.13, 0.26, 0.55] },
  nobodySinks: { rise: 0.8, blows: [0, 0.2, 0.4] },

  redHotExit: { rise: 0.75, blows: [0] },
  brushfire: { rise: 0.8, blows: [0.1, 0.42, 0.74] },
  longPour: { rise: 0.85, blows: [0.3, 0.65, 1] },
  openTheKiln: { rise: 0.75, blows: [0.22] },
  lightsOut: { rise: 0.8, blows: [0.46] },

  fullBloom: { rise: 0.8, blows: [0.36] },
  roseCage: { rise: 0.7, blows: [0, 0.11, 0.22] },
  mushroomWeather: { rise: 0.75, blows: [0, 0.62] },
  groveRemembers: { rise: 0.85, blows: [0, 0.38, 0.76] },
  grandParade: { rise: 0.7, blows: [0.6] },
  letItSnow: { rise: 0.8, blows: [0.05, 0.95] },

  eyeOfTheStorm: { rise: 0.8, blows: [0, 0.21, 0.4, 0.62, 0.9] },
  northernLights: { rise: 0.9, blows: [0.5] },
  rainCheck: { rise: 0.75, blows: [0.05, 0.7] },
  whaleFall: { rise: 0.9, blows: [0] },
  bottomless: { rise: 0.75, blows: [0.46] },
  encoreEncore: { rise: 0.75, blows: [0, 0.42, 0.84] },
  eightArms: { rise: 0.65, blows: [0, 0.12, 0.18, 0.36, 0.48, 0.54, 0.72, 0.84] },

  theDoorOpens: { rise: 0.85, blows: [0] },
  oldStones: { rise: 0.85, blows: [0.5] },
  caveIn: { rise: 0.7, blows: [0, 0.3, 0.52] },
  hallOfMirrors: { rise: 0.75, blows: [0.6] },
  rockslide: { rise: 0.7, blows: [0.5, 0.62, 0.74] },

  beforeTheThunder: { rise: 0.6, blows: [0, 0.1, 0.19, 0.29] },
  burnItAll: { rise: 0.8, blows: [0] },
  swarmSeason: { rise: 0.75, blows: [0.3] },
  groundZero: { rise: 0.85, blows: [0] },
  lastOneTruly: { rise: 0.8, blows: [0] },

  royalDecree: { rise: 0.8, blows: [0.62] },
  curtainFalls: { rise: 0.75, blows: [0] },
  wholeHerd: { rise: 0.8, blows: [0.4] },
  polarNight: { rise: 0.8, blows: [0.22] },
  comeAboard: { rise: 0.75, blows: [0.1, 0.7] },

  lastWarning: { rise: 0.75, blows: [0.36] },
  coralCathedral: { rise: 0.8, blows: [0.6] },
  strongMedicine: { rise: 0.7, blows: [0, 0.75] },
  swallowWhole: { rise: 0.7, blows: [0, 0.1] },
  unpickTheDay: { rise: 0.75, blows: [0.95] },

  playThemHome: { rise: 0.85, blows: [0.6] },
  goodNightAll: { rise: 0.85, blows: [0.2, 0.9] },
  comeCloser: { rise: 0.9, blows: [0.26] },
  oldPack: { rise: 0.85, blows: [0, 0.5] },

  allLampsLit: { rise: 0.7, blows: [0, 0.13, 0.26, 0.39, 0.52] },
  neverAHarbour: { rise: 0.85, blows: [0] },
  sevenColours: { rise: 0.6, blows: [0, 0.14, 0.27, 0.39, 0.5, 0.6, 0.78] },
  secondSunrise: { rise: 0.85, blows: [0.5] },

  roomForEveryone: { rise: 0.9, blows: [0.84] },
  stillUp: { rise: 0.85, blows: [0.5, 0.67, 0.84] },
  thisWayUp: { rise: 0.85, blows: [0.42] },
  wholeLine: { rise: 0.9, blows: [0.7, 0.88, 1.08] },
  onceMoreFromTheTop: { rise: 0.9, blows: [0.84] },

  outOfTheOven: { rise: 0.85, blows: [0.2] },
  smokeBreak: { rise: 0.8, blows: [0.1] },
  nothingHappened: { rise: 0.9, blows: [0.34] },
  oneLongBrrr: { rise: 0.7, blows: [0.64] },
  asItShouldHaveGone: { rise: 0.85, blows: [0.1, 0.72] },
  whoWokeMeUp: { rise: 0.85, blows: [0.04] },
  everyoneToBed: { rise: 0.9, blows: [0.28, 0.92] },
  wrongNumber: { rise: 0.75, blows: [0.08] },
  thereYouAre: { rise: 0.9, blows: [0.3] },
  theWholeSong: { rise: 0.6, blows: [0, 0.1, 0.2, 0.34, 0.44, 0.54, 0.68, 0.78, 0.96] },
  throwItAgain: { rise: 0.75, blows: [0.1, 0.4, 0.7] },
  meantToDoThat: { rise: 0.8, blows: [0.1] },
  fullPouch: { rise: 0.75, blows: [0.08, 0.62] },
  closingTime: { rise: 0.9, blows: [0.4] },

  lastBell: { rise: 0.85, blows: [0] },
  lowWater: { rise: 0.8, blows: [0.1, 0.9] },
  meltdown: { rise: 0.85, blows: [0, 0.4, 0.8] },
  allPoints: { rise: 0.75, blows: [0, 0.16, 0.31, 0.45, 0.6, 0.78] },
  tideComesHome: { rise: 0.9, blows: [0.18] },
} as const satisfies Record<string, Beats>

export type UltimateId = keyof typeof BEATS
export type Part = 'rise' | 'strike'

export const ULTIMATES = Object.keys(BEATS) as UltimateId[]

/** For an ultimate nobody has written yet. */
const PLAIN: Beats = { rise: 0.7, blows: [0] }

export const isUltimate = (id: string): id is UltimateId => Object.hasOwn(BEATS, id)
export const beatsOf = (id: string): Beats => (isUltimate(id) ? BEATS[id] : PLAIN)
