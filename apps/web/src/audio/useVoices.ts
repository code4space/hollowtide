import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { listen } from '../life/calls.ts'
import { audio, type Speaker } from './AudioManager.ts'

/** Once for the whole app: whoever calls on a page is heard, and falls silent with it. */
export function useCalls() {
  const { pathname } = useLocation()
  useEffect(() => listen(({ form, call, pan, own }) => audio.voice(form, call, { pan, own })), [])
  useEffect(() => () => audio.quietVoices(), [pathname])
}

/** Renders the voices of a screen before they are needed. */
export function useVoices(speakers: readonly Speaker[]) {
  const cast = JSON.stringify(speakers)
  useEffect(() => audio.prepareVoices(JSON.parse(cast) as Speaker[]), [cast])
}
