import { useState } from 'react'
import type { LookAroundResult } from '@hollowtide/contracts'
import { useLookAroundMutation } from '../../../api/endpoints'
import { errorMessage } from '../../../api/errors'
import { audio } from '../../../audio/AudioManager'
import { toast } from '../../../ui/toast'

export type Find = Pick<LookAroundResult, 'text' | 'balances'>

// Once a day at every hollow
export function useFind() {
  const [look, { isLoading }] = useLookAroundMutation()
  const [found, setFound] = useState<Find | null>(null)
  async function lookAround() {
    if (isLoading) return
    audio.play('dig')
    const { data, error } = await look()
    if (!data) return toast(errorMessage(error), { tone: 'bad' })
    audio.play('find')
    setFound(data)
  }
  return { found, isLooking: isLoading, lookAround, pocket: () => setFound(null) }
}
