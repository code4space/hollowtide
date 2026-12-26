import type { GachaState, TrailView } from '@hollowtide/contracts'
import { iconOf } from '../../lib/art'
import { TypeBadge } from '../../ui/TypeBadge'
import { formatCountdown, useNow } from '../journal/time'
import { Crest } from './Crest'
import { RARITY_NAMES } from '../roster/rarity'

const FACES = 5

const TimeLeft = ({ endsAt }: { endsAt: string }) => <time dateTime={endsAt}>{formatCountdown(endsAt, useNow(1000))}</time>

function Trails({ trails }: { trails: readonly TrailView[] }) {
  if (!trails.length) return null
  const more = trails.length - FACES
  return (
    <div className="notice-line notice-trails" data-testid="trails">
      <h3>Trails</h3>
      <ul className="notice-faces">
        {trails.slice(0, FACES).map(({ species: { id, name, sprite }, escapes }) => (
          <li key={id}><img src={iconOf(sprite)} alt={`${name}, got away ${escapes === 1 ? 'once' : `${escapes} times`}`} title={name} width={48} height={48} /></li>
        ))}
        {more > 0 && <li>+{more}</li>}
      </ul>
      <p>May come back, and trust you already.</p>
    </div>
  )
}

// The first rare tier is promised above the glade already
function Standing({ standing: { kinds, next, newcomer }, pity: { rareTier } }: Pick<GachaState, 'standing' | 'pity'>) {
  return (
    <div className="notice-line">
      <h3>{kinds} {kinds === 1 ? 'kind' : 'kinds'} befriended</h3>
      {next && next.tier > rareTier && <p className="notice-next"><Crest tier={next.tier} /><span>{RARITY_NAMES[next.tier]} ones come from <strong>{next.at}</strong></span></p>}
      {newcomer > 0 && <p data-testid="newcomer">Newcomer&apos;s luck stays with you for {newcomer === 1 ? 'one more kind' : `${newcomer} more kinds`}.</p>}
      {!next && !newcomer && <p>Everybody dares to come to you.</p>}
    </div>
  )
}

// What the harbour knows about the glade today
export const Notice = ({ state: { favoured, trails, standing, pity } }: { state: GachaState }) => (
  <aside className="glade-notice" aria-label="The glade today" data-testid="notice">
    <div className="notice-line">
      <h3>Today&apos;s tide</h3>
      <p className="notice-tide">{favoured.elements.map((element) => <TypeBadge key={element} element={element} />)}</p>
      <p>Twice as often, <TimeLeft endsAt={favoured.endsAt} /> left</p>
    </div>
    <Trails trails={trails} />
    <Standing standing={standing} pity={pity} />
  </aside>
)
