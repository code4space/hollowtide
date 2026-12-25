import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { Feature } from '@hollowtide/contracts'
import { audio, type SoundName } from '../../audio/AudioManager'
import { useBack } from '../../input'
import { personOf } from '../../lib/art'
import { Button } from '../../ui/Button'
import { pressed } from '../../ui/feel'
import { Porthole } from '../../ui/Porthole'
import { FEATURE_NEWS } from './features'
import type { News } from './unlocks'
import { FAREWELL } from './words'
import './news.css'

interface Props { news: News; onSeen: (features: Feature[]) => void; onGoodbye: () => void }

export function NewsCard({ news, onSeen, onGoodbye }: Props) {
  if (news.kind === 'goodbye') return <Goodbye onDone={onGoodbye} />
  if (news.kind === 'many') return <ManyOpened features={news.features} onDone={() => onSeen(news.features)} />
  return <Opened key={news.feature} feature={news.feature} more={news.more} onDone={() => onSeen([news.feature])} />
}

// Beside the game, never in its way
function Card({ label, sound = 'unlock', onDone, children }: { label: string; sound?: SoundName; onDone: () => void; children: ReactNode }) {
  useBack(onDone)
  useEffect(() => { audio.play(sound) }, [sound])
  return (
    <section className="pixel news-card" aria-label={label} data-testid="news-card">
      {children}
    </section>
  )
}

const Shine = ({ feature }: { feature: Feature }) => (
  <span className="news-shine" data-emblem={FEATURE_NEWS[feature].place !== undefined}>
    <img src={FEATURE_NEWS[feature].icon} alt="" draggable={false} />
  </span>
)

// A place opens its porthole, everything else hops in
function Entrance({ feature }: { feature: Feature }) {
  const { place } = FEATURE_NEWS[feature]
  return place ? <span className="news-shine"><Porthole place={place} lid="opens" /></span> : <Shine feature={feature} />
}

function Opened({ feature, more, onDone }: { feature: Feature; more: number; onDone: () => void }) {
  const { name, line, to } = FEATURE_NEWS[feature]
  const isHere = useLocation().pathname === to
  return (
    <Card label="Open now" onDone={onDone}>
      <Entrance feature={feature} />
      <p className="banner news-ribbon">Open now</p>
      <h2>{name}</h2>
      <p>{line}</p>
      <div className="news-answers">
        <Button tone={isHere ? 'yellow' : 'white'} onClick={onDone} data-testid="news-later">{isHere ? 'Good' : 'Later'}</Button>
        {!isHere && (
          <Link className="btn btn-yellow" to={to} onClick={() => { pressed(); onDone() }} data-testid="news-go">Have a look</Link>
        )}
      </div>
      {more > 0 && <p className="muted">{more === 1 ? 'And there is one more' : `And there are ${more} more`}</p>}
    </Card>
  )
}

const ManyOpened = ({ features, onDone }: { features: Feature[]; onDone: () => void }) => (
  <Card label="Open now" onDone={onDone}>
    <p className="banner news-ribbon">Open now</p>
    <h2>You have been busy</h2>
    <ul className="news-list">
      {features.map((feature) => <li key={feature}><Shine feature={feature} />{FEATURE_NEWS[feature].name}</li>)}
    </ul>
    <Button weight="primary" onClick={onDone} data-testid="news-later">Good to know</Button>
  </Card>
)

const Goodbye = ({ onDone }: { onDone: () => void }) => (
  <Card label="Perrin says goodbye" sound="notify" onDone={onDone}>
    <img className="news-person" src={personOf('perrin')} alt="" width={96} height={96} draggable={false} />
    <h2>Off you go, then</h2>
    <p>{FAREWELL}</p>
    <Button weight="primary" onClick={onDone} data-testid="news-goodbye">Thank you, Perrin</Button>
  </Card>
)
