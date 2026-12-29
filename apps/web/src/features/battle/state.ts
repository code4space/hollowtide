import type { BattleEvent, BattleView, ConditionId, UnitView } from '@hollowtide/contracts'

type EffectName = Extract<BattleEvent, { t: 'effect' }>['name']

export const CONDITION_NAMES: Record<ConditionId, string> = {
  atkUp: 'Attack Up', atkDown: 'Attack Down', defUp: 'Defence Up', defDown: 'Defence Down', spdUp: 'Speed Up', spdDown: 'Speed Down',
  regen: 'Regrowth', thorns: 'Thorns', cinders: 'Cinder Coat', static: 'Static Coat', cloak: 'Frost Cloak', toxin: 'Toxic Coat', glare: 'Glare',
  marked: 'Marked', evasion: 'Evasion', guarded: 'Guarded', mirror: 'Mirror', counter: 'Counter', seeded: 'Seeded', fuse: 'Lit Fuse',
  muffled: 'Muffled', withered: 'Withered', linked: 'Linked', heartstring: 'Heartstring', smitten: 'Smitten', threads: 'Threads', glass: 'Under Glass',
  rolling: 'Rolling', echoes: 'Echoes', lit: 'Lit', storm: 'Storm Warning', tipped: 'Tipped Over', pressed: 'Pressing', braced: 'Braced', held: 'Held',
  rise: 'Risen', clover: 'Clover', tucked: 'Tucked In', tune: 'Tune', battery: 'Battery', closed: 'Closed',
}
export const HARMFUL: ConditionId[] = ['atkDown', 'defDown', 'spdDown', 'marked', 'seeded', 'fuse', 'muffled', 'withered', 'smitten', 'tipped', 'held', 'closed']

export const EFFECT_TEXT: Record<EffectName, string> = {
  focus: 'gathers strength for its next hit',
  taunt: 'dares everyone to come closer',
  anchor: 'cannot fall before its next turn',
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
      return { ...unit, skills, effects: { ...unit.effects, taunting: false, anchored: false, hidden: false } }
    }
    return unit.effects.coveredBy === id ? { ...unit, effects: { ...unit.effects, coveredBy: null } } : unit
  })
}

// No event counts the weather down
const oneRoundOn = (weather: BattleView['weather']) => weather && { ...weather, roundsLeft: Math.max(1, weather.roundsLeft - 1) }

// Chains end with the round, helpers have one round less
function newRound(battle: BattleView, round: number): BattleView {
  const { captain } = battle
  return {
    ...patchUnits(battle, (unit) => (unit.effects.chain ? { ...unit, effects: { ...unit.effects, chain: 0 } } : unit)),
    round, weather: oneRoundOn(battle.weather), summons: battle.summons.map((summon) => ({ ...summon, rounds: Math.max(0, summon.rounds - 1) })),
    captain: captain && { ...captain, spoken: false, commands: captain.commands.map((command) => ({ ...command, restLeft: Math.max(0, command.restLeft - 1) })) },
  }
}

const withResolve = (battle: BattleView, side: 0 | 1, value: number): BattleView =>
  side === 1 ? { ...battle, rivalResolve: value } : { ...battle, captain: battle.captain && { ...battle.captain, resolve: value } }

// Nothing of a Sleeper stands without the rest
const withoutParts = (battle: BattleView, fallen: string): BattleView =>
  battle.boss?.sleeper && battle.units.some(({ id, boss }) => id === fallen && boss) ? patchUnits(battle, (unit) => (unit.side === 1 ? { ...unit, hp: 0, intent: null } : unit)) : battle

// It has struck, nobody waits for it any more
const withoutOmen = (battle: BattleView, move: string): BattleView =>
  battle.boss?.omen?.name === move ? { ...battle, boss: { ...battle.boss, omen: null } } : battle

// By is the unit whose move is playing
export function applyEvent(battle: BattleView, event: BattleEvent, by: string | null = null): BattleView {
  switch (event.t) {
    case 'round':
      return newRound(battle, event.round)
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
          { description: '', ...conditions.find(({ id }) => id === event.id), id: event.id, name: CONDITION_NAMES[event.id], turns: event.turns, good: !HARMFUL.includes(event.id) },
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
      return withoutParts(patchUnit(battle, event.unit, () => ({ hp: 0, barrier: 0, status: null, conditions: [], intent: null })), event.unit)
    case 'revive':
      return patchUnit(battle, event.unit, () => ({ hp: event.hp }))
    case 'chain':
      return patchUnit(battle, event.unit, ({ effects }) => ({ effects: { ...effects, chain: event.links } }))
    case 'summon':
      return { ...battle, summons: [...battle.summons.filter(({ id }) => id !== event.summon.id), ...(event.how === 'leaves' ? [] : [event.summon])] }
    case 'resolve':
      return withResolve(battle, event.side, event.value)
    case 'command':
      return { ...battle, captain: event.side === 0 && battle.captain ? { ...battle.captain, spoken: true } : battle.captain }
    case 'quirk':
      return patchUnit(battle, event.unit, () => ({ quirk: event.quirk }))
    case 'boss':
    case 'stage':
      return { ...battle, boss: event.boss }
    // Whatever it had raised is forgotten
    case 'phase':
      return { ...patchUnits(battle, (unit) => (unit.side === 1 ? { ...unit, intent: null } : unit)), boss: event.boss }
    case 'rewind':
      return event.units.reduce((now, { unit, hp }) => patchUnit(now, unit, () => ({ hp })), battle)
    case 'arrive': {
      const { name, sprite, elements, hp, maxHp, guard } = event
      return patchUnit(battle, event.unit, () => ({ name, sprite, elements, hp, maxHp, guard, maxGuard: guard, away: undefined, broken: false }))
    }
    case 'tell':
      // What helps was announced a turn ago
      return patchUnit(battle, event.unit, ({ intent }) => ({ intent: { ...(intent?.label === event.name && { answer: intent.answer }), label: event.name, targetId: event.target, danger: 'high', text: event.text, raised: true } }))
    case 'end':
      return { ...battle, winner: event.winner, activeUnit: null }
    case 'move':
      return patchUnit(withoutOmen(battle, event.name), event.unit, ({ skills }) => ({ intent: null, skills: skills.map((skill) => (skill.id === event.id ? { ...skill, cooldownLeft: skill.cooldown + 1 } : skill)) }))
    case 'miss':
    case 'caught':
    case 'skip':
    case 'reaction':
    case 'trait':
      return battle
    // Nobody waits for it any more
    case 'answered':
      return patchUnit(battle, event.unit, () => ({ intent: null }))
  }
}
