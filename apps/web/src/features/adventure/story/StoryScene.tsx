import type { StoryLine } from '@hollowtide/contracts'
import { sceneOf } from '../../../lib/art'
import { Modal } from '../../../ui/Modal'
import { landOf } from '../lands'
import { Reader } from './Reader'

interface Props { title: string; islandId: string; lines: StoryLine[]; onClose: () => void }

// The place itself behind the people who speak
export const StoryScene = ({ title, islandId, lines, onClose }: Props) => (
  <Modal title={title} width="wide" onClose={onClose} testId="story-scene">
    <div className="story-stage" style={{ backgroundImage: `url(${sceneOf(landOf(islandId).scene)})` }}>
      <Reader large lines={lines} onEnd={{ label: 'Back to the map', run: onClose }} />
    </div>
  </Modal>
)
