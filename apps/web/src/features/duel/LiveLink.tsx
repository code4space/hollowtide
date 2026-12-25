import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import type { LiveEvent } from '@hollowtide/contracts'
import { api, useGetCurrentDuelQuery } from '../../api/endpoints'
import { connectLive, openLine } from '../../api/live'
import { useAppDispatch, useAppSelector } from '../../app/store'
import { audio } from '../../audio/AudioManager'
import { DuelNotices } from './DuelNotices'
import { duelHeard, duelLoaded, lineChanged } from './duelSlice'

// Hears the server for the whole app
export function LiveLink() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const paused = useAppSelector((state) => state.duel.line === 'replaced')
  const { currentData, startedTimeStamp: askedAt = 0, fulfilledTimeStamp: heardAt = 0 } = useGetCurrentDuelQuery()

  useEffect(() => {
    if (currentData) dispatch(duelLoaded({ view: currentData.duel, askedAt, heardAt }))
  }, [currentData, askedAt, heardAt, dispatch])

  useEffect(() => {
    if (paused) return
    function onEvent(event: LiveEvent) {
      // Anything may have changed while away
      if (event.t === 'ready') dispatch(api.util.invalidateTags(['Duel', 'Lobby', 'Friends']))
      if (event.t === 'changed') dispatch(api.util.invalidateTags([event.what === 'friends' ? 'Friends' : 'Lobby']))
      if (event.t !== 'duel') return
      const { step } = event
      dispatch(duelHeard(step))
      if (step.duel.result) dispatch(api.util.invalidateTags(['Player', 'Gacha', 'Lobby']))
      if (!step.opening) return
      dispatch(api.util.invalidateTags(['Lobby']))
      audio.play('bell')
      navigate('/duel/battle')
    }
    return openLine({
      connect: (signal) => dispatch(connectLive(signal)),
      onEvent,
      onStatus: (status) => dispatch(lineChanged(status)),
    })
  }, [paused, dispatch, navigate])

  return <DuelNotices />
}
