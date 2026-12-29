import type { EvolutionNeedView } from '@hollowtide/contracts'
import { featureIcon, resourceIcon, rungIcon, statIcon, treasureIcon, uiIcon } from '../../../lib/art'

type Kind = EvolutionNeedView['kind']
const ICONS: Record<Kind, string> = {
  level: statIcon('power'), dust: resourceIcon('dust'), keepsake: uiIcon('chest'), memory: uiIcon('bookmark'), kinds: uiIcon('paw'), friend: uiIcon('paw'), island: uiIcon('compass'),
  secrets: uiIcon('scroll'), tower: featureIcon('tower'), star: statIcon('star'), rank: rungIcon('touch'), fed: uiIcon('heart'), bond: uiIcon('heart'), find: uiIcon('magnifier'),
  amber: treasureIcon('amber'), echoes: treasureIcon('echoes'), trial: uiIcon('seal'),
}
// A price is shown as itself
export const needIcon = ({ kind, cost }: Pick<EvolutionNeedView, 'kind' | 'cost'>) => (cost && cost !== 'echoes' ? resourceIcon(cost) : ICONS[kind])
