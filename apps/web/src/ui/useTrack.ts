import { useEffect } from 'react'
import { audio, type TrackName } from '../audio/AudioManager'

export function useTrack(track: TrackName | null) {
  useEffect(() => {
    audio.setTrack(track)
  }, [track])
}
