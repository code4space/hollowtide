import type { ReactionId, WeatherId } from '@hollowtide/contracts'
import { emblemOf, keepsakeIcon, reactionIcon, uiIcon, weatherIcon, type Place } from '../../lib/art'
import { KEEPSAKES } from '../../lib/game'
import { Icon } from '../Icon'
import { Example } from './Example'

const PLACES: Place[] = ['adventure', 'arena', 'duels', 'tower', 'encounter', 'collection', 'almanac', 'journal']
const WEATHER: WeatherId[] = ['springTide', 'kilnHeat', 'thunderhead', 'overgrowth', 'longDusk']
const REACTIONS: ReactionId[] = ['wildfire', 'shatter', 'conduct', 'flashpoint', 'rudeAwakening']
const SIGNS = [
  'chevronDown', 'chevronLeft', 'chevronUp', 'chevronRight', 'arrow', 'check', 'close', 'plus', 'minus', 'lock', 'seal', 'waxSeal', 'bookmark',
  'magnifier', 'sort', 'filter', 'paw', 'heart', 'speech', 'sleep', 'note', 'skull', 'tideGauge', 'clock', 'info', 'compass', 'refresh', 'flag',
  'dots', 'keys', 'target', 'turn', 'trophy', 'chest', 'scroll',
]

export const Icons = () => (
  <div className="gallery-grid">
    <Example code='emblemOf("tower", lit)'>
      {PLACES.map((place) => (
        <Icon key={place} src={emblemOf(place)} size={64} label={place} />
      ))}
    </Example>
    <Example code='keepsakeIcon("bell", large)'>
      {KEEPSAKES.map((id) => (
        <Icon key={id} src={keepsakeIcon(id, true)} size={96} label={id} />
      ))}
      {KEEPSAKES.map((id) => (
        <Icon key={id} src={keepsakeIcon(id)} label={id} />
      ))}
    </Example>
    <Example code='weatherIcon(id), reactionIcon(id)'>
      {WEATHER.map((id) => (
        <Icon key={id} src={weatherIcon(id)} size={64} label={id} />
      ))}
      {REACTIONS.map((id) => (
        <Icon key={id} src={reactionIcon(id)} size={64} label={id} />
      ))}
    </Example>
    <Example code='uiIcon("paw")'>
      {SIGNS.map((name) => (
        <span key={name} title={name}>
          <Icon src={uiIcon(name)} label={name} />
        </span>
      ))}
    </Example>
  </div>
)
