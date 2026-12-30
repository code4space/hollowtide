import type { BattleView, BossPhase, UnitView } from '@hollowtide/contracts'
import type { Look, SleeperShow } from './types'

const NOTHING = { name: '', description: '' }
const DUMMY: UnitView = {
  id: 'lead', side: 1, boss: true, name: '', level: 1, elements: [], role: 'Tanker', tier: 5, sprite: '', nature: null, look: null, rank: 1,
  hp: 1, maxHp: 1, barrier: 0, guard: 1, maxGuard: 1, broken: false, stats: { atk: 1, def: 1, spd: 1 }, weakTo: [], resists: [], status: null, conditions: [],
  effects: { taunting: false, anchored: false, extraTurn: false, hidden: false, coveredBy: null, nextHit: null, chain: 0 },
  trait: null, passive: NOTHING, skills: [], ultimate: null, intent: null, part: false,
}

// A battle nobody fights, so a giant can be drawn outside of one
export function calmLook({ id, figures }: SleeperShow, { phase = 1, asleep = false, wide = true }: { phase?: BossPhase; asleep?: boolean; wide?: boolean } = {}): Look {
  const unit = asleep ? { ...DUMMY, hp: 0 } : DUMMY
  const parts = figures.slice(1).map((_, i): UnitView => ({ ...DUMMY, id: `part${i}`, boss: false, part: true }))
  const battle: BattleView = {
    id: 'calm', mode: 'deep', version: 0, round: 1, activeUnit: null, order: [], nextOrder: [], units: [unit, ...parts], momentum: [0, 0], teamBonuses: [], winner: null, rewards: null,
    boss: { name: '', rule: '', phase, notice: '', gauge: null, omen: null, sleeper: { id, depth: 1, restless: false, gates: [], phaseName: '', marks: [], ghost: null, row: null, next: null } },
    islandId: null, lesson: null, drill: null, weather: null, captain: null, rivalResolve: null, summons: [], pressure: 0, forecast: [], mate: null, vow: null,
  }
  return { battle, unit, phase, wide, asleep }
}
