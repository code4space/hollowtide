import type { MomentName, Scene } from '../names.ts'

export interface Happening {
  name: MomentName
  /** Mean seconds between two of them. */
  every: number
  volume: number
}

const now = (name: MomentName, every: number, volume = 1): Happening => ({ name, every, volume })

export const HAPPENINGS: Record<Scene, Happening[]> = {
  harbor: [now('gull', 17, 0.8), now('hull', 11), now('rope', 15), now('buoyBell', 34, 0.7)],
  cove: [now('bird', 13, 0.7), now('drip', 19, 0.6), now('windChime', 26, 0.7), now('gull', 48, 0.35), now('pebbles', 31, 0.6)],
  drybell: [now('farBell', 38, 0.8), now('sand', 14), now('gull', 27, 0.5), now('rope', 23, 0.7)],
  lanternmire: [now('drip', 7, 0.9), now('frog', 12, 0.8), now('owl', 36, 0.8), now('flutter', 19, 0.7), now('bubbles', 16)],
  kiln: [now('ember', 6, 0.8), now('glassPing', 13, 0.8), now('steam', 21), now('hammer', 30, 0.8)],
  vane: [now('vaneSqueak', 14, 0.7), now('gust', 11), now('cable', 24, 0.8), now('bird', 41, 0.3)],
  stillwater: [now('groan', 24), now('drip', 15, 0.7), now('glassTone', 29, 0.8), now('whale', 55, 0.7)],
  tower: [now('pebbles', 16, 0.8), now('chain', 24, 0.7), now('farBell', 60, 0.4), now('drip', 21, 0.6), now('gust', 27, 0.5)],
  undertow: [now('hull', 9, 0.9), now('whale', 41, 0.8), now('groan', 22, 0.9), now('chain', 27, 0.5), now('drip', 14, 0.6), now('farBell', 66, 0.4)],
  mill: [now('drip', 8, 0.7), now('rope', 21, 0.7), now('shutter', 33, 0.6), now('hull', 27, 0.4)],
  stair: [now('drip', 9, 0.9), now('sunkenBell', 31, 0.8), now('lampBreath', 17, 0.6), now('bubbles', 26, 0.6), now('groan', 58, 0.4)],
  orrery: [now('gears', 12, 0.6), now('brassWind', 16, 0.8), now('lostTeeth', 29, 0.7), now('farThunder', 43, 0.8), now('cable', 37, 0.4)],
  lanternNight: [now('lampChime', 10, 0.8), now('hummed', 23, 0.7), now('flutter', 17, 0.6)],
  gullRaid: [now('gull', 5), now('squawk', 6), now('flutter', 10), now('crate', 19)],
  fogBell: [now('fogBell', 13), now('foghorn', 37, 0.8)],
  marketDay: [now('coins', 8, 0.8), now('chatter', 7, 0.8), now('handbell', 21, 0.8), now('crate', 25, 0.6)],
  fallingStars: [now('star', 5, 0.9), now('glassTone', 26, 0.5)],
}
