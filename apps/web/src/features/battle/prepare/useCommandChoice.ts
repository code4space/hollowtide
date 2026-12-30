import { useRef, useState } from 'react'
import type { CaptainSheet, CommandId } from '@hollowtide/contracts'
import { useSaveCommandsMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'

// Every tap is saved, the last one wins
export function useCommandChoice({ commands, slots }: CaptainSheet) {
  const [save, saving] = useSaveCommandsMutation()
  const [wanted, setWanted] = useState<CommandId[] | null>(null)
  const [incoming, setIncoming] = useState<CommandId | null>(null)
  const [note, setNote] = useState('')
  const next = useRef<CommandId[] | null>(null)
  const sending = useRef(false)
  const chosen = wanted ?? commands.filter((command) => command.chosen).map(({ id }) => id)

  async function send(ids: CommandId[]) {
    next.current = ids
    if (sending.current) return
    sending.current = true
    while (next.current) {
      const commandIds: CommandId[] = next.current
      next.current = null
      const { error } = await save({ commandIds })
      if (error) {
        next.current = null
        setWanted(null)
      }
      setNote(error ? '' : 'Saved.')
    }
    sending.current = false
  }

  // The server keeps no order, so neither do we
  function settle(ids: CommandId[], sound: 'teamIn' | 'teamOut') {
    const ordered = commands.map(({ id }) => id).filter((id) => ids.includes(id))
    audio.play(sound)
    setIncoming(null)
    setNote('Saving...')
    setWanted(ordered)
    void send(ordered)
  }

  function leave(id: CommandId) {
    if (incoming) return settle([...chosen.filter((other) => other !== id), incoming], 'teamIn')
    if (chosen.length === 1) {
      audio.play('miss')
      return setNote('A captain needs at least one.')
    }
    settle(chosen.filter((other) => other !== id), 'teamOut')
  }

  function toggle(id: CommandId) {
    if (chosen.includes(id)) return leave(id)
    if (chosen.length < slots) return settle([...chosen, id], 'teamIn')
    audio.play('select')
    setNote('')
    setIncoming(incoming === id ? null : id)
  }

  return { chosen, incoming, note, error: saving.error, toggle, leave }
}
