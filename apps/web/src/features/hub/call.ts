import type { AdventureView, BattleView, DuelView, IslandNodeView, IslandView, PlayerView, TowerRunView } from '@hollowtide/contracts'
import type { Place } from '../../lib/art'
import { MODE_NAMES } from '../../lib/game'

export interface Call {
  to: string
  place: Place
  // Picture in public/scenes
  picture: string
  kicker: string
  title: string
  text: string
  action: string
  testId: string
  // Perrin's nudge for new drifters
  tip?: string
}

interface Board {
  player: PlayerView
  battle?: BattleView | null
  run?: TowerRunView | null
  duel?: DuelView | null
  adventure?: AdventureView | null
}

const isNewcomer = ({ trainerLevel, creatureCount }: PlayerView) => trainerLevel === 1 && creatureCount <= 2

const ISLANDS = new Set(['drybell', 'lanternmire', 'kiln', 'vane', 'stillwater'])
const pictureOf = (islandId: string | null | undefined) => `battle/${islandId && ISLANDS.has(islandId) ? islandId : 'drybell'}`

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

export function pickCall({ player, battle = null, run = null, duel = null, adventure = null }: Board): Call {
  if (duel) {
    return {
      to: '/duel/battle', place: 'duels', picture: 'battle/arena', testId: 'hub-return-duel',
      kicker: 'Your duel', title: duel.opponent.username, text: 'Waiting for you, and so is the clock', action: 'Return',
    }
  }
  if (battle) {
    return {
      to: '/battle', place: battle.mode === 'tower' ? 'tower' : battle.islandId ? 'adventure' : 'arena', testId: 'resume-battle',
      picture: battle.islandId ? pictureOf(battle.islandId) : battle.mode === 'tower' ? 'battle/tower' : 'battle/arena',
      kicker: `${MODE_NAMES[battle.mode]} battle`, title: 'Unfinished fight', text: `Round ${battle.round}, and nobody has blinked`, action: 'Resume',
    }
  }
  if (run) {
    return {
      to: '/tower', place: 'tower', picture: 'battle/tower', testId: 'hub-tower',
      kicker: 'The Spire', title: `Floor ${run.floor}`, text: run.next.theme?.name ?? 'Your crew is on the stairs', action: 'Climb on',
    }
  }
  if (isNewcomer(player) && player.balances.draw > 0) {
    return {
      to: '/encounter', place: 'encounter', picture: 'encounter', testId: 'hub-encounter',
      kicker: 'The reeds are rustling', title: 'A second friend', text: `${player.balances.draw} draws ready`, action: 'Go and look',
      tip: 'One driftkin is brave. Two is a crew. Start here.',
    }
  }
  const base = { to: '/adventure', place: 'adventure', testId: 'hub-adventure' } as const
  const landing = adventure && sail(adventure)
  if (landing) return { ...base, ...landing, tip: isNewcomer(player) ? `${landing.title} is waiting. Hop in.` : undefined }
  if (player.storyFinished) {
    return { ...base, picture: 'battle/stillwater', kicker: 'The tide is back', title: 'The islands', text: 'It brought things with it', action: 'Set sail' }
  }
  return {
    ...base, picture: 'battle/drybell', kicker: 'Next landing', title: 'The islands', text: 'Find out why the tide stopped', action: 'Set sail',
    tip: isNewcomer(player) ? 'Drybell Cay is waiting. Hop in.' : undefined,
  }
}
