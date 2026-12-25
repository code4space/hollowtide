import { useEffect, useReducer, useState, type RefObject } from 'react'
import type { BattleAction, BattleView, UnitView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { nearest } from '../../../input/geometry'
import { inputMode } from '../../../input/mode'
import type { Aiming } from '../stage/Stage'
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

export function useDeck({ root, battle, busy, playing, act, skipAhead, onSight }: Options) {
  const [state, dispatch] = useReducer(deckReducer, FRESH)
  const [look, setLook] = useState<Look | null>(null)
  const [queued, setQueued] = useState<CardId | null>(null)
  const { own, actor } = useActor(battle)
  const live = own !== null && !busy
  const cards = cardsOf(battle, actor)
  const card = cards.find(({ id }) => id === state.card) ?? cards[0]!

  const turn = live ? `${battle.id} ${battle.version}` : null
  const [seen, setSeen] = useState<string | null>(null)
  if (turn && turn !== seen) {
    setSeen(turn)
    setLook(null)
    setQueued(null)
    dispatch({ type: 'turn', unit: actor.id, usable: cards.filter(isReady).map(({ id }) => id), queued })
  }

  const targets = live ? targetsOf(battle, actor, card) : []
  const forecast = forecastOf(battle, card)
  const refocus = useDeckFocus({ root, live, turn, state, lookedAt: look?.by === 'focus' ? look.id : null })

  function submit(action: BattleAction | null) {
    if (!action) return
    audio.play('select')
    dispatch({ type: 'done' })
    setLook(null)
    act(action)
  }
  const fire = (chosen: Card, target: string | null) => submit(toAction(chosen, actor, target ?? actor.id))

  function choose(id: CardId, press: Press) {
    if (playing) {
      setQueued(id)
      return skipAhead?.()
    }
    const chosen = cards.find((one) => one.id === id)
    if (!live || !chosen) return
    setLook(null)
    const again = state.card === id && (state.step !== 'cards' || state.armed)
    if (!isReady(chosen)) {
      audio.play('miss')
      return dispatch({ type: 'point', card: id, unit: actor.id })
    }
    if (again) return confirm()
    if (id === 'items') {
      audio.play('select')
      return dispatch({ type: 'open', item: actor.items[0]?.id ?? null })
    }
    if (isAimed(chosen)) {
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
    if (state.step === 'items') return spend(state.target)
    if (state.step === 'target') return fire(card, state.target)
    if (state.armed) return fire(card, null)
    choose(card.id, 'click')
  }

  const spend = (id: string | null) => {
    const item = actor.items.find((one) => one.id === id)
    if (item) submit({ type: 'item', itemId: item.id })
  }

  function steer(step: 1 | -1) {
    if (playing) return skipAhead?.()
    if (!live) return
    audio.play('tick')
    setLook(null)
    if (state.step === 'cards') {
      const next = neighbour(cards.map(({ id }) => id), card.id, step)
      return dispatch({ type: 'point', card: next!, unit: actor.id })
    }
    const list = state.step === 'items' ? actor.items.map(({ id }) => id) : inOrder(root.current, targets.map(({ id }) => id))
    const next = neighbour<string>(list, state.target, step)
    if (next) dispatch({ type: 'target', target: next })
  }

  // Between the two rows of a phone
  function climb(direction: 'up' | 'down') {
    if (playing) return skipAhead?.()
    if (!live || state.step !== 'cards') return steer(direction === 'up' ? -1 : 1)
    audio.play('tick')
    setLook(null)
    const others = cards.filter(({ id }) => id !== card.id)
    const boxes = others.map(({ id }) => boxOf(root.current, id))
    const next = others[nearest(boxOf(root.current, card.id), boxes, direction)]
    if (next) dispatch({ type: 'point', card: next.id, unit: actor.id })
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
    if (!live || (state.step === 'cards' && !state.armed)) return false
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
  const area = live && !looking && (card.aim === 'foes' || card.aim === 'team' || (card.aim === 'self' && state.armed))
  const aiming: Aiming = live
    ? { legal, reached: area ? targets.map(({ id }) => id) : [], main: state.step === 'target' && !looking ? state.target : null, friendly: targets.filter(({ side }) => side === actor.side).map(({ id }) => id), forecast: looking ? new Map() : forecast }
    : NO_AIM

  useEffect(() => {
    if (state.armed && !live) dispatch({ type: 'back' })
  }, [live, state.armed])

  return {
    live, looking, actor, cards, card, state, aiming, look,
    sight: look?.id ?? (state.step === 'target' ? state.target : null) ?? actor.id,
    point: (id: CardId) => live && dispatch({ type: 'point', card: id, unit: actor.id }),
    pointItem: (id: string) => dispatch({ type: 'target', target: id }),
    unlook: () => setLook(null),
    choose, confirm, steer, climb, survey, back, press, pointAt, spend, refocus,
  }
}

export type Deck = ReturnType<typeof useDeck>
