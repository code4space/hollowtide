import { useCallback, useEffect, useRef, useState } from 'react'
import type { BattleStep, BattleView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { useVoices } from '../../audio/useVoices'
import { speak } from '../../life/calls'
import type { BattleSpeed } from '../settings/settingsSlice'
import { spritesOf } from './boss/sprites'
import { celebrate } from './celebrate'
import { criesOf } from './cries'
import { paceOf } from './pace'
import { buildFrames, openingFrames, type Frame } from './timeline'
import { playScore } from './score'
import { useSheets } from './useSheets'

interface Playback {
  final: BattleView | null
  frames: Frame[]
  index: number
  history: string[]
}

const empty: Playback = { final: null, frames: [], index: 0, history: [] }

export function usePlayback(speed: BattleSpeed) {
  const [state, setState] = useState<Playback>(empty)
  const { final, frames, index } = state
  const pace = paceOf(speed)
  const sheets = useSheets(final ? spritesOf(final) : [])
  useVoices(final?.units.map(({ sprite, look }) => ({ form: sprite, own: look?.voice ?? false })) ?? [])
  const scores = (final?.units.flatMap(({ ultimate }) => ultimate?.id ?? []) ?? []).join()
  useEffect(() => { if (scores) audio.prepareUltimates(scores.split(',')) }, [scores])
  const playing = index < frames.length && speed !== 'skip'
  const frame = playing && sheets.ready ? frames[index] : undefined

  useEffect(() => {
    if (index >= frames.length) return
    const skip = speed === 'skip'
    if (!skip && !sheets.ready) return
    const duration = skip ? 0 : frames[index]!.duration / pace
    const timer = setTimeout(
      () => setState((previous) => ({ ...previous, index: skip ? frames.length : index + 1 })),
      duration,
    )
    return () => clearTimeout(timer)
  }, [frames, index, speed, pace, sheets.ready])

  const paceNow = useRef(pace)
  useEffect(() => { paceNow.current = pace }, [pace])
  useEffect(() => {
    if (!frame) return
    if (frame.sound) audio.play(frame.sound)
    for (const { name, delay = 0, ...voice } of frame.sounds ?? []) audio.play(name, { ...voice, delay: delay / paceNow.current })
    criesOf(frame).forEach(speak)
    if (frame.finale) audio.slow()
  }, [frame])
  useEffect(() => {
    if (frame?.ending && final) celebrate(final)
  }, [frame, final])

  // Runs on through later beats, unless they are skipped
  const breakOff = useRef(() => {})
  useEffect(() => {
    if (!frame?.score) return
    breakOff.current()
    breakOff.current = playScore(frame, paceNow.current)
  }, [frame])
  const replaced = frames.length === 0
  useEffect(() => { if (replaced || speed === 'skip') breakOff.current() }, [replaced, speed])
  // Another fight, or none
  useEffect(() => () => breakOff.current(), [final?.id])

  // replaces everything
  const reset = useCallback((battle: BattleView) => setState({ ...empty, final: battle }), [])
  const clear = useCallback(() => setState(empty), [])
  const skipAhead = useCallback(() => {
    breakOff.current()
    setState((previous) => ({ ...previous, index: previous.frames.length }))
  }, [])

  const play = useCallback((from: BattleView, step: BattleStep) => {
    setState((previous) => ({
      final: step.battle,
      frames: [...(step.opening ? openingFrames(from) : []), ...buildFrames(from, step.events, step.battle)],
      index: 0,
      history: [...previous.history, ...previous.frames.map((item) => item.message)],
    }))
  }, [])

  // Queues behind whatever still plays
  const follow = useCallback((step: BattleStep) => {
    setState((previous) => {
      const { final: shown } = previous
      const isNext = shown?.id === step.battle.id && step.battle.version === shown.version + 1
      if (step.opening && shown?.id !== step.battle.id) {
        const board = { ...step.opening, order: step.battle.order }
        return { ...empty, final: step.battle, frames: [...openingFrames(board), ...buildFrames(board, step.events, step.battle)] }
      }
      if (!shown || !isNext) return previous
      return { ...previous, final: step.battle, frames: [...previous.frames, ...buildFrames(shown, step.events, step.battle)] }
    })
  }, [])
  // Jumps ahead only when behind
  const catchUp = useCallback((battle: BattleView) => {
    setState((previous) => (previous.final?.id === battle.id && previous.final.version >= battle.version ? previous : { ...empty, final: battle }))
  }, [])

  const seen = frames.slice(0, playing ? index + 1 : frames.length).map((item) => item.message)

  return {
    final,
    frame,
    playing,
    sheets,
    shown: playing ? frames[index]!.battle : final,
    log: [...state.history, ...seen].filter(Boolean),
    play,
    follow,
    catchUp,
    reset,
    clear,
    skipAhead,
  }
}
