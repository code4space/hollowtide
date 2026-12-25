import { useState } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { useStarUpMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { resourceIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { ErrorAlert } from '../../../ui/states'

export function StarUp({ creature, shards }: { creature: CreatureView; shards: number | undefined }) {
  const [starUp, request] = useStarUpMutation()
  const [gained, setGained] = useState(false)
  const { starUpCost: cost, star, levelCap } = creature

  async function raise() {
    const result = await starUp(creature.id)
    if (!result.data) return
    audio.play('levelUp')
    setGained(true)
  }

  return (
    <div className="roost-star-up">
      {cost !== null && (
        <Button tone="dark" disabled={request.isLoading || (shards !== undefined && shards < cost)} onClick={raise} data-testid="star-up">
          Add a star
          <span className="roost-price"><Icon src={resourceIcon('shard')} /> {cost}</span>
        </Button>
      )}
      <p role="status">
        {gained ? `${star} stars now. It can grow to level ${levelCap}.` : cost === null ? 'All its stars are lit.' : shards !== undefined && `You have ${shards} shards`}
      </p>
      <ErrorAlert error={request.error} />
    </div>
  )
}
