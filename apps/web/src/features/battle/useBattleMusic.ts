import { useEffect } from 'react'
import type { BattleView } from '@hollowtide/contracts'
import { useGetAdventureQuery } from '../../api/endpoints'
import { audio, type TrackName } from '../../audio/AudioManager'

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
  if (battle.boss) return battle.islandId === 'stillwater' ? 'finale' : 'warden'
  if (battle.mode === 'tower') return 'tower'
  return rival || battle.mode === 'duel' ? 'rival' : 'battle'
}

// Leaves the music alone once decided
export function useBattleMusic(battle: BattleView | null) {
  const rival = useRivalFight(battle)
  const over = !battle || battle.winner !== null
  const track = over ? null : trackFor(battle, rival)
  const tense = !over && (battle.boss?.phase === 2 || inDanger(battle))

  useEffect(() => {
    if (track) audio.setTrack(track)
  }, [track])
  useEffect(() => {
    audio.setIntensity(tense ? 1 : 0)
  }, [tense])
  // intensity outlives tracks
  useEffect(() => () => audio.setIntensity(0), [])
}
