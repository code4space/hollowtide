import { useEffect } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { useGetAdventureQuery } from '../../api/endpoints'
import { audio, type Intensity, type TrackName } from '../../audio/AudioManager'
import { useAmbience } from '../../audio/useAmbience'
import { usePart } from '../../audio/usePart'
import { showOf } from './boss/registry'
import type { Frame } from './frame'

const DANGER_SHARE = 0.35

function inDanger(battle: BattleView) {
  const team = battle.units.filter((unit) => unit.side === 0)
  const share = team.reduce((sum, unit) => sum + unit.hp / unit.maxHp, 0) / Math.max(1, team.length)
  return share < DANGER_SHARE
}

function useRivalFight(battle: BattleView | null) {
  const { data } = useGetAdventureQuery(undefined, { skip: battle?.mode !== 'adventure' })
  const nodeId = data?.expedition?.nodeId
  const island = data?.islands.find((item) => item.id === data.expedition?.islandId)
  return island?.nodes.find((node) => node.id === nodeId)?.kind === 'rival'
}

export function trackFor(battle: BattleView, rival: boolean): TrackName {
  if (battle.mode === 'trial') return 'rival'
  if (battle.boss?.sleeper) return showOf(battle)?.track ?? 'warden'
  if (battle.boss) return battle.islandId === 'stillwater' ? 'finale' : 'warden'
  if (battle.mode === 'tower') return 'tower'
  return rival || battle.mode === 'duel' ? 'rival' : 'battle'
}

// A Sleeper adds a layer with every phase
export function intensityOf(battle: BattleView): Intensity {
  const { boss } = battle
  if (boss?.sleeper && boss.phase === 3) return 2
  return boss?.phase === 2 || inDanger(battle) ? 1 : 0
}

// No song while a Sleeper still sleeps, or sleeps again
export function isHushed(frame: Pick<Frame, 'boss'> | undefined) {
  const { moment, card } = frame?.boss ?? {}
  return moment === 'sinks' || moment === 'sleeps' || (moment === 'wakes' && !card)
}

// Leaves the music alone once decided
export function useBattleMusic(battle: BattleView | null, frame?: Frame) {
  const rival = useRivalFight(battle)
  const over = !battle || battle.winner !== null
  const track = over ? null : trackFor(battle, rival)
  const intensity = over ? 0 : intensityOf(battle)
  const hushed = isHushed(frame) || Boolean(battle && showOf(battle)?.hushed?.(battle))

  useEffect(() => {
    if (!track) return
    audio.prepare(track)
    audio.setTrack(hushed ? null : track)
  }, [track, hushed])
  useEffect(() => {
    audio.setIntensity(intensity)
  }, [intensity])
  usePart(battle?.mode === 'trial' ? 'trials' : null)
  useAmbience(battle?.boss?.sleeper ? 'undertow' : null)
  // intensity outlives tracks
  useEffect(() => () => audio.setIntensity(0), [])
}
