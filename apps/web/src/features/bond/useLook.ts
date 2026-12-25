import { useRef } from 'react'
import type { Look, LookBody } from '@hollowtide/contracts'
import { api, useWearMutation } from '../../api/endpoints'
import { useAppDispatch } from '../../app/store'

// Changes at once, and goes back when the server says no
export function useLook(creatureId: string, worn: Look) {
  const dispatch = useAppDispatch()
  const [send, { error }] = useWearMutation()
  const sending = useRef(false)
  const wanted = useRef<LookBody | null>(null)

  function show(look: Look) {
    dispatch(api.util.updateQueryData('getCompanion', creatureId, ({ creature }) => { creature.bond.look = look }))
    dispatch(api.util.updateQueryData('getCreature', creatureId, ({ bond }) => { bond.look = look }))
  }

  async function wear(change: LookBody) {
    show({ ...worn, ...change })
    wanted.current = { ...wanted.current, ...change }
    if (sending.current) return
    sending.current = true
    let kept = worn
    while (wanted.current) {
      const body: LookBody = wanted.current
      wanted.current = null
      const { data } = await send({ id: creatureId, ...body })
      if (data) kept = data.creature.bond.look
      else wanted.current = null
      show({ ...kept, ...wanted.current as LookBody | null })
    }
    sending.current = false
  }

  return { wear, error }
}
