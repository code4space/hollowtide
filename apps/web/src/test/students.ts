import type { BattleAction, BattleStep, BattleView, PracticeId } from '@hollowtide/contracts'
import { cardsOf, isReady, targetsOf, toAction } from '../features/battle/deck/cards'
import { begin, follow, goOn, isLook, taskOf, type CoachState } from '../features/practice/coach/coach'
import { scriptOf } from '../features/practice/coach/scripts'
import type { Task } from '../features/practice/coach/types'

// Stand-ins for a player
export interface Fight { opening: BattleStep; act: (action: BattleAction) => BattleStep }
export type Student = (battle: BattleView, task: Task | null) => BattleAction
export interface Said { round: number; kind: 'task' | 'look' | 'reply'; title: string; text: string; at?: Task['at']; battle: BattleView }

const meIn = ({ units, activeUnit }: BattleView) => units.find(({ id }) => id === activeUnit)!

export const stubborn: Student = (battle) => ({ type: 'attack', target: targetsOf(battle, meIn(battle), cardsOf(battle, meIn(battle))[0])[0]!.id })

// Hits as hard as it can, without an ultimate
export const sensible: Student = (battle) => {
  const me = meIn(battle)
  const row = battle.forecast.filter(({ action }) => action !== 'ultimate' && (action === 'attack' || me.skills.some(({ id, cooldownLeft }) => id === action && !cooldownLeft))).sort((a, b) => b.damage - a.damage)[0]
  return !row || row.action === 'attack' ? stubborn(battle, null) : { type: 'skill', skillId: row.action, target: row.target }
}

export const obedient: Student = (battle, task) => {
  const at = task?.at
  if (at?.on === 'command') return { type: 'command', commandId: at.command }
  const card = at?.on === 'card' ? cardsOf(battle, meIn(battle)).find(({ id }) => id === at.card) : undefined
  const legal = targetsOf(battle, meIn(battle), card)
  const target = legal.find(({ id }) => at?.on === 'card' && id === at.target) ?? legal[0]
  return (card && target && toAction(card, meIn(battle), target.id)) || sensible(battle, null)
}

export const wayward = (random: () => number): Student => (battle) => {
  const some = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]!
  const words = battle.captain?.commands.filter(({ blocked, target }) => blocked === null && target !== 'ally') ?? []
  if (words.length && random() < 0.3) return { type: 'command', commandId: some(words).id }
  const card = some(cardsOf(battle, meIn(battle)).filter(isReady))
  return toAction(card, meIn(battle), some(targetsOf(battle, meIn(battle), card)).id)!
}

const MOST_MOVES = 80

// Plays a whole lesson the way the page does
export function attend(lesson: PracticeId, fight: Fight, student: Student) {
  const script = scriptOf(lesson)!
  let { battle } = fight.opening
  let state: CoachState = begin(script, battle)
  const said: Said[] = []
  let moves = 0

  function listen(): Task | null {
    if (state.reply) {
      said.push({ ...state.reply, round: battle.round, kind: 'reply', battle })
      state = goOn(script, state, battle)
      return listen()
    }
    const task = taskOf(script, state, battle)
    if (task) said.push({ ...task, round: battle.round, kind: isLook(script, state) ? 'look' : 'task', battle })
    if (!task || !isLook(script, state)) return task
    state = goOn(script, state, battle)
    return listen()
  }

  while (battle.winner === null && moves < MOST_MOVES) {
    const action = student(battle, listen())
    const step = fight.act(action)
    state = follow(script, state, { before: battle, after: step.battle, action, events: step.events })
    battle = step.battle
    moves += 1
  }
  return { said, state, battle, moves }
}
