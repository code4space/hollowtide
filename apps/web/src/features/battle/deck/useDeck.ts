import { useEffect, useReducer, useState, type RefObject } from 'react'
import type { BattleAction, BattleView, UnitView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { nearest } from '../../../input/geometry'
import { inputMode } from '../../../input/mode'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import type { Aiming } from '../stage/Stage'
import { callsOf, CAPTAIN_CARD, isCall } from './calls'
import { cardsOf, firstTarget, forecastOf, isAimed, isReady, targetsOf, toAction, type Card, type CardId } from './cards'
import { deckReducer, FRESH, neighbour } from './deckState'
import { boxOf, inOrder } from './reach'
import { useActor } from './useActor'
import { useDeckFocus } from './useDeckFocus'

interface Options {
  // Everything the keys may reach
  root: RefObject<HTMLElement | null>
  battle: BattleView
  // Still sending or still playing
  busy: boolean
  playing: boolean
  act: (action: BattleAction) => void
  skipAhead?: () => void
  onSight: (unitId: string) => void
}

export type Press = 'click' | 'touch' | 'key'
interface Look { id: string; by: 'focus' | 'hover' }

const NO_AIM: Aiming = { legal: [], reached: [], main: null, friendly: [], forecast: new Map() }
// Room for the captain beside the cards, as in captain.css
const SPREAD = '(min-width: 1340px)'

export function useDeck({ root, battle, busy, playing, act, skipAhead, onSight }: Options) {
  const [state, dispatch] = useReducer(deckReducer, FRESH)
  const [look, setLook] = useState<Look | null>(null)
  const [queued, setQueued] = useState<CardId | null>(null)
  const spread = useMediaQuery(SPREAD)
  const { own, actor } = useActor(battle)
  const live = own !== null && !busy
  const cards = cardsOf(battle, actor)
  const calls = callsOf(battle)
  const all = [...cards, ...calls, ...(calls.length && !spread ? [CAPTAIN_CARD] : [])]
  const card = all.find(({ id }) => id === state.card) ?? cards[0]!
  const calling = live && isCall(card.id)
  // What the arrows walk over
  const within = spread ? all : all.filter(({ id }) => isCall(id) === calling)

  const turn = live ? `${battle.id} ${battle.version}` : null
  const [seen, setSeen] = useState<string | null>(null)
  if (turn && turn !== seen) {
    setSeen(turn)
    setLook(null)
    setQueued(null)
    dispatch({ type: 'turn', unit: actor.id, usable: all.filter(isReady).map(({ id }) => id), queued })
  }

  const targets = live ? targetsOf(battle, actor, card) : []
  const forecast = forecastOf(battle, card)
  const refocus = useDeckFocus({ root, live, turn, state, lookedAt: look?.by === 'focus' ? look.id : null })

  function submit(action: BattleAction | null) {
    if (!action) return
    // An order has a call of its own
    if (action.type !== 'command') audio.play('select')
    dispatch({ type: 'done' })
    setLook(null)
    act(action)
  }
  // Nothing to choose when only one lies there
  function soleOf(chosen: Card) {
    const [first, second] = chosen.aim === 'fallen' ? targetsOf(battle, actor, chosen) : []
    return first && !second ? first.id : null
  }
  const fire = (chosen: Card, target: string | null) => submit(toAction(chosen, actor, target ?? soleOf(chosen) ?? actor.id))
  const point = (id: CardId) => dispatch({ type: 'point', card: id, unit: actor.id })

  function enterCalls() {
    audio.play('open')
    setLook(null)
    point((calls.find(isReady) ?? calls[0]!).id)
  }
  function leaveCalls() {
    audio.play('shut')
    setLook(null)
    point(spread ? (state.cardOf[actor.id] ?? 'attack') : 'captain')
  }
  function toggleCalls() {
    if (playing) return skipAhead?.()
    if (!live || !calls.length) return
    return calling ? leaveCalls() : enterCalls()
  }

  function choose(id: CardId, press: Press) {
    if (id === 'captain') return toggleCalls()
    if (playing) {
      setQueued(id)
      return skipAhead?.()
    }
    const chosen = all.find((one) => one.id === id)
    if (!live || !chosen) return
    setLook(null)
    const again = state.card === id && (state.step !== 'cards' || state.armed)
    if (!isReady(chosen)) {
      audio.play('miss')
      return point(id)
    }
    if (again) return confirm()
    if (isAimed(chosen) && !soleOf(chosen)) {
      audio.play('select')
      const legal = targetsOf(battle, actor, chosen)
      const last = state.lastTargets.find((target) => legal.some((unit) => unit.id === target)) ?? null
      return dispatch({ type: 'aim', card: id, unit: actor.id, target: firstTarget(legal, chosen, forecastOf(battle, chosen), chosen.aim === 'enemy' ? last : null) })
    }
    if (press === 'click') return fire(chosen, null)
    audio.play('select')
    dispatch({ type: 'arm', card: id, unit: actor.id })
  }

  function confirm() {
    if (playing) return skipAhead?.()
    if (!live) return
    if (state.step === 'target') return fire(card, state.target)
    if (state.armed) return fire(card, null)
    choose(card.id, 'click')
  }

  function steer(step: 1 | -1) {
    if (playing) return skipAhead?.()
    if (!live) return
    audio.play('tick')
    setLook(null)
    if (state.step === 'cards') return point(neighbour(within.map(({ id }) => id), card.id, step)!)
    const next = neighbour<string>(inOrder(root.current, targets.map(({ id }) => id)), state.target, step)
    if (next) dispatch({ type: 'target', target: next })
  }

  // Between the rows of the cards
  function climb(direction: 'up' | 'down') {
    if (playing) return skipAhead?.()
    if (!live || state.step !== 'cards') return steer(direction === 'up' ? -1 : 1)
    audio.play('tick')
    setLook(null)
    const others = within.filter(({ id }) => id !== card.id)
    const boxes = others.map(({ id }) => boxOf(root.current, id))
    const next = others[nearest(boxOf(root.current, card.id), boxes, direction)]
    if (next) point(next.id)
  }

  // Q and E walk over everybody still standing
  function survey(step: 1 | -1) {
    const standing = (side: 0 | 1) => inOrder(root.current, battle.units.filter((unit) => unit.side === side && unit.hp > 0).map(({ id }) => id))
    const next = neighbour([...standing(0), ...standing(1)], look?.id ?? null, step)
    if (!next) return
    audio.play('tick')
    setLook({ id: next, by: 'focus' })
  }

  // False lets the battle menu open
  function back(): boolean {
    if (look?.by === 'focus') return (setLook(null), true)
    if (!live) return false
    if (state.step === 'cards' && !state.armed) return calling && (leaveCalls(), true)
    audio.play('click')
    dispatch({ type: 'back' })
    return true
  }

  function press(unit: UnitView) {
    if (playing) return skipAhead?.()
    if (state.step === 'target' && targets.some(({ id }) => id === unit.id)) return fire(card, unit.id)
    onSight(unit.id)
  }

  const legal = state.step === 'target' ? targets.map(({ id }) => id) : []
  function pointAt(unit: UnitView, by: Look['by']) {
    if (legal.includes(unit.id)) {
      setLook(null)
      return dispatch({ type: 'target', target: unit.id })
    }
    // A closed sheet hands its focus back
    if (by === 'focus' && inputMode() !== 'keys') return refocus()
    setLook({ id: unit.id, by })
  }

  const looking = look?.by === 'focus'
  const area = live && !looking && (card.aim === 'foes' || card.aim === 'team' || (card.aim === 'self' && (state.armed || calling)))
  const aiming: Aiming = live
    ? { legal, reached: area ? targets.map(({ id }) => id) : [], main: state.step === 'target' && !looking ? state.target : null, friendly: targets.filter(({ side }) => side === actor.side).map(({ id }) => id), forecast: looking ? new Map() : forecast }
    : NO_AIM

  useEffect(() => {
    if (state.armed && !live) dispatch({ type: 'back' })
  }, [live, state.armed])

  return {
    live, looking, actor, cards, calls, card, state, aiming, look, spread, calling,
    // Lying down, so no body to press
    lying: state.step === 'target' && card.aim === 'fallen' ? targets : [],
    sight: look?.id ?? (state.step === 'target' ? state.target : null) ?? actor.id,
    point: (id: CardId) => live && point(id),
    unlook: () => setLook(null),
    choose, confirm, steer, climb, survey, back, press, pointAt, refocus,
  }
}

export type Deck = ReturnType<typeof useDeck>
