import type { BondStep, SceneView } from '@hollowtide/contracts'
import { bondIcon, uiIcon } from '../../lib/art'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'

interface Props { scenes: readonly SceneView[]; ladder: readonly BondStep[]; onWatch: (sceneId: string) => void }

export function Scenes({ scenes, ladder, onWatch }: Props) {
  const rankName = (rank: number) => ladder.find((step) => step.rank === rank)?.name ?? 'a later rank'
  // One brass plate is enough
  const next = scenes.find(({ lines, seen }) => lines && !seen)?.id
  return (
    <ul className="bond-scenes" data-testid="bond-scenes">
      {scenes.map(({ id, title, opensAt, seen, lines }) => (
        <li key={id} data-open={lines !== null}>
          <Icon src={lines ? bondIcon('scene') : uiIcon('lock')} size={48} />
          <p>
            <b>{lines ? title : 'A scene for two'}</b>
            <span>{lines ? (seen ? 'You were there.' : 'It is waiting for you.') : `Opens when it is ${rankName(opensAt)}.`}</span>
          </p>
          {lines && <Button weight={id === next ? 'primary' : 'normal'} size={seen ? 'small' : undefined} onClick={() => onWatch(id)} data-testid={`scene-${id}`}>{seen ? 'Again' : 'Watch'}</Button>}
        </li>
      ))}
    </ul>
  )
}
