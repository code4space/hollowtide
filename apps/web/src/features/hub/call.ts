import type { AdventureView, BattleView, DeepView, DuelView, IslandNodeView, IslandView, JourneyStepView, MillView, PlayerView, TowerRunView } from '@hollowtide/contracts'
import type { Place } from '../../lib/art'
import { MODE_NAMES } from '../../lib/game'
import { nextBelow, placeOf } from '../deep/sleepers'

export interface Call {
  to: string
  // The Cove has no place on the quay
  place: Place | null
  // Picture in public/scenes
  picture: string
  kicker: string
  title: string
  text: string
  action: string
  testId: string
  // Perrin's words while the guide runs
  tip?: string
  step?: JourneyStepView
}

interface Board {
  player: PlayerView
  battle?: BattleView | null
  run?: TowerRunView | null
  duel?: DuelView | null
  adventure?: AdventureView | null
  deep?: DeepView
  mill?: MillView
}

const ISLANDS = new Set(['drybell', 'lanternmire', 'kiln', 'vane', 'stillwater'])
const pictureOf = (islandId: string | null | undefined) => `battle/${islandId && ISLANDS.has(islandId) ? islandId : 'drybell'}`

function sceneOf({ mode, islandId }: BattleView): Pick<Call, 'place' | 'picture'> {
  if (mode === 'deep') return { place: 'deep', picture: 'battle/undertow' }
  if (mode === 'trial') return { place: null, picture: 'battle/stillwater' }
  if (islandId) return { place: 'adventure', picture: pictureOf(islandId) }
  return mode === 'tower' ? { place: 'tower', picture: 'battle/tower' } : { place: 'arena', picture: 'battle/arena' }
}

// First fight or find on the way that is still open
function nextStop({ nodes, camps }: IslandView): IslandNodeView | undefined {
  const reached = new Set(nodes.filter(({ id, cleared }) => cleared || camps.includes(id)).flatMap(({ exits }) => exits))
  const open = nodes.filter(({ cleared, kind }) => !cleared && kind !== 'camp')
  return open.find(({ id }) => reached.has(id)) ?? open[0]
}
const describe = ({ name, level }: IslandNodeView) => (level === null ? name : `${name}, level ${level}`)

function sail({ islands, expedition }: AdventureView): Pick<Call, 'kicker' | 'title' | 'text' | 'action' | 'picture'> | null {
  const away = expedition && islands.find(({ id }) => id === expedition.islandId)
  if (away) {
    const here = away.nodes.find(({ id }) => id === expedition.nodeId)
    return { kicker: 'Your crew is ashore', title: away.name, text: here ? `Waiting at ${here.name}` : away.tagline, action: 'Carry on', picture: pictureOf(away.id) }
  }
  const island = islands.find(({ unlocked, completed }) => unlocked && !completed)
  if (!island) return null
  const stop = nextStop(island)
  return { kicker: 'Next landing', title: island.name, text: stop ? `Ahead: ${describe(stop)}` : island.tagline, action: 'Set sail', picture: pictureOf(island.id) }
}

const LESSONS: Record<string, { place: Place | null; picture: string }> = {
  '/cove': { place: null, picture: 'battle/drybell' },
  '/adventure': { place: 'adventure', picture: 'battle/drybell' },
  '/encounter': { place: 'encounter', picture: 'encounter' },
  '/journal': { place: 'journal', picture: 'harbor' },
  '/prepare': { place: 'arena', picture: 'battle/arena' },
}

function lesson(step: JourneyStepView, adventure: AdventureView | null): Call {
  const { place, picture } = LESSONS[step.to] ?? LESSONS['/cove']!
  const landing = place === 'adventure' && adventure ? sail(adventure) : null
  return {
    to: step.to, place, picture: landing?.picture ?? picture, testId: 'hub-lesson',
    kicker: `Step ${step.at} of ${step.of}`, title: step.title, text: step.task, action: 'Go there', tip: step.tip, step,
  }
}

// Every island is quiet, so look under them
function dive(deep: DeepView): Call | null {
  const sleeper = nextBelow(deep)
  return sleeper ? {
    to: placeOf(sleeper.id), place: 'deep', picture: 'battle/undertow', testId: 'hub-dive',
    kicker: sleeper.wins ? 'It cannot sleep' : 'Somebody woke up', title: sleeper.name, text: sleeper.place, action: 'Go down',
  } : null
}

// Somebody sits on a stool and waits to be fetched
function fetch({ workers }: MillView): Call | null {
  const [first, ...others] = workers.filter(({ ready }) => ready).map(({ creature }) => creature.species.name)
  if (!first) return null
  return {
    to: '/mill', place: 'mill', picture: 'mill/view', testId: 'hub-fetch',
    kicker: 'The Tide Mill', title: others.length ? `${others.length + 1} are done` : `${first} is done`, text: 'Waiting on a stool, a little wiser', action: 'Bring home',
  }
}

export function pickCall({ player, battle = null, run = null, duel = null, adventure = null, deep, mill }: Board): Call {
  if (duel) {
    return {
      to: '/duel/battle', place: 'duels', picture: 'battle/arena', testId: 'hub-return-duel',
      kicker: 'Your duel', title: duel.opponent.username, text: 'Waiting for you, and so is the clock', action: 'Return',
    }
  }
  if (battle) {
    return {
      to: '/battle', ...sceneOf(battle), testId: 'resume-battle',
      kicker: battle.mode === 'deep' || battle.mode === 'trial' ? MODE_NAMES[battle.mode] : `${MODE_NAMES[battle.mode]} battle`, title: 'Unfinished fight', text: `Round ${battle.round}, and nobody has blinked`, action: 'Resume',
    }
  }
  if (run) {
    return {
      to: '/tower', place: 'tower', picture: 'battle/tower', testId: 'hub-tower',
      kicker: 'The Spire', title: `Floor ${run.floor}`, text: run.next.theme?.name ?? 'Your crew is on the stairs', action: 'Climb on',
    }
  }
  if (player.journey.step) return lesson(player.journey.step, adventure)
  const waiting = mill && fetch(mill)
  if (waiting) return waiting
  const base = { to: '/adventure', place: 'adventure', testId: 'hub-adventure' } as const
  const landing = adventure && sail(adventure)
  if (landing) return { ...base, ...landing }
  const below = deep && dive(deep)
  if (player.storyFinished && below) return below
  if (player.storyFinished) {
    return { ...base, picture: 'battle/stillwater', kicker: 'The tide is back', title: 'The islands', text: 'It brought things with it', action: 'Set sail' }
  }
  return { ...base, picture: 'battle/drybell', kicker: 'Next landing', title: 'The islands', text: 'Find out why the tide stopped', action: 'Set sail' }
}
