import { useState } from 'react'
import type { LookAroundResult } from '@hollowtide/contracts'
import { useLookAroundMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'

export type Find = Pick<LookAroundResult, 'text' | 'balances'>

// Once a day at every hollow
export function useFind() {
  const [look, { isLoading, error }] = useLookAroundMutation()
  const [found, setFound] = useState<Find | null>(null)
  async function lookAround() {
    if (isLoading) return
    audio.play('dig')
    const { data } = await look()
    if (!data) return
    audio.play('find')
    setFound(data)
  }
  return { found, error, isLooking: isLoading, lookAround, pocket: () => setFound(null) }
}
