import type { IslandView, Keepsake } from '@hollowtide/contracts'
import type { TrackName } from '../../audio/AudioManager'

export type LandId = 'drybell' | 'lanternmire' | 'kiln' | 'vane' | 'stillwater'
interface Land { track: TrackName; warden: string; portrait: string; keepsake: Keepsake; scene: string }

// What everybody in the harbour knows about each island
const LANDS: Record<LandId, Land> = {
  drybell: { track: 'drybell', warden: 'Isolde Brack', portrait: 'isolde', keepsake: 'bell', scene: 'battle/drybell' },
  lanternmire: { track: 'lanternmire', warden: 'Nettie Sallow', portrait: 'nettie', keepsake: 'wick', scene: 'battle/lanternmire' },
  kiln: { track: 'kiln', warden: 'Tobin Ashgrove', portrait: 'tobin', keepsake: 'glass', scene: 'battle/kiln' },
  vane: { track: 'vane', warden: 'Orla Quill', portrait: 'orla', keepsake: 'feather', scene: 'battle/vane' },
  stillwater: { track: 'stillwater', warden: 'Halden Sable', portrait: 'halden', keepsake: 'drop', scene: 'battle/stillwater' },
}

export const isLand = (id: string): id is LandId => Object.hasOwn(LANDS, id)
// An island nobody has drawn yet borrows the first one
export const landIdOf = (id: string): LandId => (isLand(id) ? id : 'drybell')
export const landOf = (id: string): Land => LANDS[landIdOf(id)]

export type IslandState = 'locked' | 'completed' | 'open'
export const islandState = ({ unlocked, completed }: IslandView): IslandState => (!unlocked ? 'locked' : completed ? 'completed' : 'open')
