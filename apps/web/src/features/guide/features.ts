import type { Feature } from '@hollowtide/contracts'
import { emblemOf, nodeIcon, placeIcon, uiIcon, type Place } from '../../lib/art'

export const EVERY_FEATURE: readonly Feature[] = [
  'cove', 'starter', 'care', 'harbour', 'adventure', 'captain', 'encounter', 'collection', 'almanac', 'journal', 'bonds',
  'arena', 'evolution', 'tower', 'duels', 'highStakes', 'tides', 'deep', 'mill', 'mate', 'stair', 'orrery', 'calling',
]

export interface FeatureNews {
  name: string
  line: string
  // Page where it can be tried
  to: string
  icon: string
  // Has a porthole at the harbour
  place?: Place
  // Perrin's task that is all about it
  step?: string
  // No use before this task is done
  after?: string
}

const placed = (place: Place) => ({ icon: emblemOf(place, true), place })

export const FEATURE_NEWS: Record<Feature, FeatureNews> = {
  cove: { name: 'The Cove', line: 'A quiet beach, for you and whoever you bring.', to: '/cove', icon: nodeIcon('spring') },
  starter: { name: 'Your first partner', line: 'Three of them are waiting on the beach. All three are pretending not to.', to: '/starter', icon: uiIcon('paw'), step: 'partner' },
  care: { name: 'Looking after a Familiar', line: 'A hand held out flat, and a snack in the other one.', to: '/cove', icon: uiIcon('heart'), step: 'trust' },
  harbour: { name: 'The harbour', line: 'Everything starts from this quay. So do most arguments.', to: '/', icon: uiIcon('flag'), step: 'ropes' },
  adventure: { name: 'Adventure', line: 'Five islands, and a sea that has gone missing.', to: '/adventure', ...placed('adventure'), step: 'landing' },
  captain: { name: 'Your commands', line: 'They have started to listen. Now you need something to shout.', to: '/practice', icon: uiIcon('flag'), step: 'word' },
  encounter: { name: 'Encounter', line: 'Somebody is always rustling in the reeds.', to: '/encounter', ...placed('encounter'), step: 'company' },
  collection: { name: 'Collection', line: 'Everybody who came along, in one room.', to: '/collection', ...placed('collection'), after: 'company' },
  almanac: { name: 'The Almanac', line: 'A field guide that fills up as you meet them.', to: '/almanac', ...placed('almanac') },
  journal: { name: 'The Journal', line: 'The story, the requests, and what people pay for them.', to: '/journal', ...placed('journal'), step: 'pages' },
  bonds: { name: 'Wishes and presents', line: 'Your Familiars have started to want things.', to: '/cove', icon: uiIcon('speech'), step: 'wishes' },
  arena: { name: 'The Arena', line: 'A chalk ring on the quay, and no hard feelings.', to: '/prepare', ...placed('arena'), step: 'practice' },
  evolution: { name: 'Evolution', line: 'Some Familiars are not finished yet. They know it, too.', to: '/collection', icon: uiIcon('refresh') },
  tower: { name: 'The Spire', line: 'It goes up. Nobody has found where it stops.', to: '/tower', ...placed('tower') },
  deep: { name: 'The Undertow', line: 'Something sleeps under every island. It has begun to turn over.', to: '/deep', ...placed('deep') },
  duels: { name: 'Duels and friends', line: 'Real people, with teams of their own.', to: '/duel', ...placed('duels') },
  highStakes: { name: 'High Stakes', line: 'Bigger prizes, and a wager you may not get back.', to: '/prepare', icon: uiIcon('skull') },
  tides: { name: 'Tide events', line: 'Every day the Cove is up to something else.', to: '/cove', icon: uiIcon('tideGauge') },
  mill: { name: 'The Tide Mill', line: 'It turns again. Somebody has to keep it company.', to: '/mill', icon: uiIcon('refresh') },
  mate: { name: 'Your first mate', line: 'Takes the wheel in waters you already know.', to: '/prepare', icon: uiIcon('flag') },
  stair: { name: 'The Sunken Stair', line: 'It goes down further than the water does.', to: '/encounter?place=stair', icon: placeIcon('stair', true) },
  orrery: { name: 'The Broken Orrery', line: 'The sky fell in here, and stayed.', to: '/encounter?place=orrery', icon: placeIcon('orrery', true) },
  calling: { name: 'Calling at the hollows', line: 'Somebody else may stand in the reeds for a while.', to: '/encounter', icon: uiIcon('speech') },
}
