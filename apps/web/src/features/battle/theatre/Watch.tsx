import { useState } from 'react'
import type { SkillView, UltimateView } from '@hollowtide/contracts'
import { useGetRehearsalQuery } from '../../../api/endpoints'
import { Button } from '../../../ui/Button'
import { Facts } from '../../../ui/Facts'
import { Modal } from '../../../ui/Modal'
import { QueryState } from '../../../ui/states'
import { Theatre } from './Theatre'
import './watch.css'

interface Props {
  creatureId: string
  move: SkillView | UltimateView
  onClose: () => void
}

// A move on the real stage, against foes of straw
export default function Watch({ creatureId, move, onClose }: Props) {
  const isSkill = 'rank' in move
  const rehearsal = useGetRehearsalQuery({ id: creatureId, skill: isSkill ? move.id : undefined })
  const [take, setTake] = useState(0)
  const [over, setOver] = useState(false)
  return (
    <Modal title={move.name} onClose={onClose} width="stage" testId="watch">
      <QueryState query={rehearsal}>{(data) => <Theatre rehearsal={data} take={take} onEnd={() => setOver(true)} />}</QueryState>
      <div className="watch-bar">
        <p>{move.description}.</p>
        <Facts facts={move.facts} size="small" />
        <Button
          weight="primary"
          disabled={!over}
          data-testid="watch-again"
          onClick={() => {
            setOver(false)
            setTake(take + 1)
          }}
        >
          Again
        </Button>
      </div>
    </Modal>
  )
}
