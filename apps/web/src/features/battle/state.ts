import type { BattleEvent, BattleView, ConditionId, UnitView } from '@hollowtide/contracts'

type EffectName = Extract<BattleEvent, { t: 'effect' }>['name']

export const CONDITION_NAMES: Record<ConditionId, string> = {
  atkUp: 'Attack Up', atkDown: 'Attack Down', defUp: 'Defence Up', defDown: 'Defence Down', spdUp: 'Speed Up', spdDown: 'Speed Down',
  regen: 'Regrowth', thorns: 'Thorns', cinders: 'Cinder Coat', static: 'Static Coat', cloak: 'Frost Cloak', toxin: 'Toxic Coat', glare: 'Glare',
  marked: 'Marked', evasion: 'Evasion', guarded: 'Guarded', mirror: 'Mirror', counter: 'Counter', seeded: 'Seeded', fuse: 'Lit Fuse',
  muffled: 'Muffled', withered: 'Withered', linked: 'Linked', heartstring: 'Heartstring', smitten: 'Smitten', threads: 'Threads', glass: 'Under Glass',
  rolling: 'Rolling', echoes: 'Echoes', lit: 'Lit', storm: 'Storm Warning', tipped: 'Tipped Over',
}
export const HARMFUL: ConditionId[] = ['atkDown', 'defDown', 'spdDown', 'marked', 'seeded', 'fuse', 'muffled', 'withered', 'smitten', 'tipped']

export const EFFECT_TEXT: Record<EffectName, string> = {
  focus: 'gathers strength for its next hit',
  taunt: 'dares everyone to come closer',
  anchor: 'ties on an Anchor Cord',
  fog: 'hides in fog',
  brew: 'is powered up',
  extraTurn: 'gains an extra turn',
  endured: 'endured the hit',
  hidden: 'slips out of sight',
  cover: 'is covered by a teammate',
  refresh: 'feels its skills come back',
}

export const unitName = (battle: BattleView, id: string) => {
  const unit = battle.units.find((candidate) => candidate.id === id)
  if (!unit) return 'Unknown'
  return unit.side === 1 ? `Enemy ${unit.name}` : unit.name
}

const patchUnits = (battle: BattleView, patch: (unit: UnitView) => UnitView): BattleView => ({ ...battle, units: battle.units.map(patch) })
const patchUnit = (battle: BattleView, id: string, patch: (unit: UnitView) => Partial<UnitView>) =>
  patchUnits(battle, (unit) => (unit.id === id ? { ...unit, ...patch(unit) } : unit))

function applyEffect({ effects }: UnitView, name: EffectName, by: string | null): UnitView['effects'] {
  switch (name) {
    case 'focus': return { ...effects, nextHit: effects.nextHit ?? 'Next hit: stronger' }
    case 'taunt': return { ...effects, taunting: true, hidden: false }
    case 'anchor': return { ...effects, anchored: true }
    case 'fog': return { ...effects, fogged: true }
    case 'brew': return { ...effects, brew: Math.max(1, effects.brew) }
    case 'extraTurn': return { ...effects, extraTurn: true }
    case 'hidden': return { ...effects, hidden: true, taunting: false }
    case 'cover': return { ...effects, coveredBy: by }
    case 'endured':
    case 'refresh': return effects
  }
}

// Stances last until the unit is up again
function startTurn(battle: BattleView, id: string): BattleView {
  return patchUnits({ ...battle, activeUnit: id }, (unit) => {
    if (unit.id === id) {
      const skills = unit.skills.map((skill) => ({ ...skill, cooldownLeft: Math.max(0, skill.cooldownLeft - 1) }))
      return { ...unit, skills, effects: { ...unit.effects, taunting: false, anchored: false, fogged: false, hidden: false } }
    }
    return unit.effects.coveredBy === id ? { ...unit, effects: { ...unit.effects, coveredBy: null } } : unit
  })
}

// No event counts the weather down
const oneRoundOn = (weather: BattleView['weather']) => weather && { ...weather, roundsLeft: Math.max(1, weather.roundsLeft - 1) }

// By is the unit whose move is playing
export function applyEvent(battle: BattleView, event: BattleEvent, by: string | null = null): BattleView {
  switch (event.t) {
    case 'round':
      return { ...battle, round: event.round, weather: oneRoundOn(battle.weather) }
    case 'turn':
      return startTurn(battle, event.unit)
    case 'damage':
      return patchUnit(battle, event.unit, () => ({ hp: event.hp, barrier: event.barrier }))
    case 'tick':
    case 'heal':
    case 'tip':
      return patchUnit(battle, event.unit, () => ({ hp: event.hp }))
    case 'barrier':
      return patchUnit(battle, event.unit, () => ({ barrier: event.barrier }))
    case 'guard':
      return patchUnit(battle, event.unit, () => ({ guard: event.guard }))
    case 'break':
      return patchUnit(battle, event.unit, () => ({ broken: true, guard: 0, intent: null }))
    case 'recover':
      return patchUnit(battle, event.unit, (unit) => ({ broken: false, guard: unit.maxGuard }))
    case 'status':
      return patchUnit(battle, event.unit, () => ({ status: { kind: event.kind, turns: event.turns } }))
    case 'cured':
      return patchUnit(battle, event.unit, () => ({ status: null }))
    case 'condition':
      return patchUnit(battle, event.unit, ({ conditions }) => ({
        conditions: [
          ...conditions.filter(({ id }) => id !== event.id),
          { id: event.id, name: CONDITION_NAMES[event.id], description: '', turns: event.turns, good: !HARMFUL.includes(event.id) },
        ],
      }))
    case 'conditionEnd':
      return patchUnit(battle, event.unit, ({ conditions }) => ({ conditions: conditions.filter(({ id }) => id !== event.id) }))
    case 'effect':
      return patchUnit(battle, event.unit, (unit) => ({ effects: applyEffect(unit, event.name, by) }))
    case 'momentum': {
      const momentum: [number, number] = [...battle.momentum]
      momentum[event.side] = event.value
      return { ...battle, momentum }
    }
    case 'weather':
      return { ...battle, weather: event.weather }
    case 'pressure':
      return { ...battle, pressure: event.percent }
    case 'order':
      return { ...battle, order: event.order }
    case 'faint':
      return patchUnit(battle, event.unit, () => ({ hp: 0, barrier: 0, status: null, conditions: [], intent: null }))
    case 'boss':
      return { ...battle, boss: event.boss }
    case 'end':
      return { ...battle, winner: event.winner, activeUnit: null }
    case 'move':
      return patchUnit(battle, event.unit, ({ skills }) => ({ intent: null, skills: skills.map((skill) => (skill.name === event.name ? { ...skill, cooldownLeft: skill.cooldown + 1 } : skill)) }))
    case 'miss':
    case 'caught':
    case 'skip':
    case 'reaction':
    case 'trait':
      return battle
  }
}
