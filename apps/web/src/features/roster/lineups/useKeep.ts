import type { LineupsView } from '@hollowtide/contracts'
import { useSaveLineupMutation } from '../../../api/endpoints'
import { errorMessage } from '../../../api/errors'
import { audio } from '../../../audio/AudioManager'
import { uiIcon } from '../../../lib/art'
import { toast } from '../../../ui/toast'
import type { Keeping } from './Saved'
import { sameCrew } from './sides'

// One tap keeps an idea, unless every place is taken
export function useKeep({ saved, slots }: Pick<LineupsView, 'saved' | 'slots'>, onFull: (keeping: Keeping) => void) {
  const [save, { isLoading }] = useSaveLineupMutation()
  return async (keeping: Keeping) => {
    if (isLoading) return
    const already = saved.find(({ creatureIds }) => sameCrew(creatureIds, keeping.ids))
    if (already) return toast(`You keep these three already, as ${already.name}`)
    const slot = Array.from({ length: slots }, (_, at) => at + 1).find((place) => !saved.some((one) => one.slot === place))
    if (!slot) return onFull(keeping)
    const { error } = await save({ slot, name: keeping.name, creatureIds: keeping.ids })
    if (error) return toast(errorMessage(error), { tone: 'bad' })
    audio.play('lineupKept')
    toast(`${keeping.name} is kept in place ${slot}`, { icon: uiIcon('bookmark') })
  }
}
