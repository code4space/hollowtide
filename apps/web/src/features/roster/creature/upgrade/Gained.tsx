import { useEffect, useState } from 'react'
import type { SkillView } from '@hollowtide/contracts'
import { useGetRehearsalQuery } from '../../../../api/endpoints'
import { useOwnSounds } from '../../../../audio/OwnSounds'
import { Button } from '../../../../ui/Button'
import { Icon } from '../../../../ui/Icon'
import { Modal } from '../../../../ui/Modal'
import { QueryState } from '../../../../ui/states'
import { Theatre } from '../../../battle/theatre/Theatre'
import '../../../battle/theatre/watch.css'
import { iconOfRank, shapeOf } from './ranks'
import './gained.css'

interface Props { creatureId: string; skill: SkillView; rank: number; onClose: () => void }

// Something opened: its name, and the ability once on the real stage
export default function Gained({ creatureId, skill, rank, onClose }: Props) {
  const rehearsal = useGetRehearsalQuery({ id: creatureId, skill: skill.id }, { refetchOnMountOrArgChange: true })
  const [take, setTake] = useState(0)
  const rung = skill.rungs.find((one) => one.rank === rank)
  const sounds = useOwnSounds()
  const theme = shapeOf(rank, skill.rungs) === 'crown' ? 'mastery' : 'newTouch'
  useEffect(() => sounds.play(theme), [sounds, theme])
  return (
    <Modal title={`${skill.name}, rank ${rank}`} onClose={onClose} width="stage" testId="gained">
      <QueryState query={rehearsal}>{(data) => <Theatre rehearsal={data} take={take} />}</QueryState>
      <div className="watch-bar roost-gained">
        <span className="roost-gained-seal"><Icon src={iconOfRank(rank, skill.rungs)} size={72} /></span>
        <div>
          <h3>{rung?.name}</h3>
          <p>{rung?.text}.</p>
        </div>
        <Button tone="dark" onClick={() => setTake(take + 1)}>Once more</Button>
        <Button weight="primary" onClick={onClose} data-focus-first data-testid="gained-done">Keep going</Button>
      </div>
    </Modal>
  )
}
