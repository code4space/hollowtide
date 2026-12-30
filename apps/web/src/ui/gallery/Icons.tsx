import type { CommandId, FactIcon, ReactionId, SummonId, WeatherId } from '@hollowtide/contracts'
import { commandIcon, emblemOf, keepsakeIcon, reactionIcon, summonIcon, uiIcon, weatherIcon, type Place } from '../../lib/art'
import { KEEPSAKES } from '../../lib/game'
import { Facts } from '../Facts'
import { Icon } from '../Icon'
import { Example } from './Example'

const PLACES: Place[] = ['adventure', 'arena', 'duels', 'tower', 'deep', 'encounter', 'collection', 'almanac', 'journal']
const WEATHER: WeatherId[] = ['springTide', 'kilnHeat', 'thunderhead', 'overgrowth', 'longDusk']
const REACTIONS: ReactionId[] = ['wildfire', 'shatter', 'conduct', 'flashpoint', 'rudeAwakening']
const COMMANDS: CommandId[] = ['press', 'brace', 'mend', 'gap', 'toll', 'notYet', 'allHands', 'comeAbout', 'turnTide']
const SUMMONS: SummonId[] = ['swarm', 'shade', 'snowman', 'smallSun', 'pinwheel']
const FACTS: FactIcon[] = ['damage', 'heal', 'barrier', 'guard', 'buff', 'debuff', 'status', 'tempo', 'momentum', 'weather', 'summon', 'stance', 'special']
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
    <Example code='commandIcon(id), summonIcon(id)'>
      {COMMANDS.map((id) => <Icon key={id} src={commandIcon(id)} size={48} label={id} />)}
      {SUMMONS.map((id) => <Icon key={id} src={summonIcon(id)} size={48} label={id} />)}
    </Example>
    <Example code='<Facts facts={facts} size="small" brief limit={3} />'>
      <Facts facts={FACTS.map((icon) => ({ icon, text: `${icon}, one foe, 2 turns: What it means` }))} />
      <Facts facts={FACTS.map((icon) => ({ icon, text: `${icon}, one foe` }))} size="small" limit={6} />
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
