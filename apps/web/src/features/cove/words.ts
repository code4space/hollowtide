import type { CareAct, CornerId, NatureId } from '@hollowtide/contracts'
import type { SoundName } from '../../audio/names'
import type { Surface } from './land'

export const WAKING = 'You wake up on sand, next to your boat. The boat has a hole in it. The sea went out some days ago, and has not said when it will be back.'
export const COMPANY = 'Somebody sneezes. Three somebodies are on the beach with you now: one is running, one is asleep, and one is certainly not behind the driftwood.'
export const signText = (corner: CornerId, opensWith: string | null) =>
  `${{ shore: 'The sign is blank.', grove: 'The reeds are thicker than your arm, and they are not moving.', cave: 'The water in the cave mouth is deep, and very cold.', jetty: 'Most of the jetty has gone to live elsewhere.' }[corner]}${opensWith ? ` Under it somebody wrote: "${opensWith} first."` : ''}`

export const ACT_NAMES: Record<CareAct, string> = { pet: 'Pet', feed: 'Feed', play: 'Play', talk: 'Talk', rest: 'Rest', gift: 'Gift', practise: 'Practise' }
// Until the care icons are drawn
export const ACT_STAND_INS: Record<CareAct, string> = { pet: 'paw', feed: 'heart', play: 'coinflip', talk: 'speech', rest: 'sleep', gift: 'chest', practise: 'target' }

export const STEPS: Record<Surface, readonly [SoundName, number]> = {
  sand: ['step', 0.78], grass: ['step', 0.92], stone: ['step', 1.2], wood: ['step', 1.04], mud: ['step', 0.62], water: ['wave', 2.2],
}
export const LANDMARK_NAMES = [['boat', 'Your boat'], ['bell', 'A bell'], ['prints', 'Footprints'], ['bottle', 'A bottle']] as const
export const MANNERS: Record<NatureId, string> = {
  playful: 'It ran all the way here, and has forgotten why.', shy: 'It thinks that you cannot see it. You nod, and say nothing.', sleepy: 'It opens one eye. You have been noticed, and filed under tomorrow.',
  curious: 'It has already looked in your satchel.', mischievous: 'It has something behind its back.', protective: 'It puts itself between you and the sea.', affectionate: 'It leans against your leg, all of it.',
}
export const SIGN_NAMES: Record<CornerId, string> = { shore: 'A sign', grove: 'Sign at the reeds', cave: 'Sign at the cave', jetty: 'Sign at the jetty' }
